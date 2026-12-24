import { AwsClient } from 'aws4fetch';
import {
	copyFileSync,
	existsSync,
	mkdirSync,
	readFileSync,
	readdirSync,
	renameSync,
	rmSync,
	statSync,
	writeFileSync
} from 'node:fs';
import { randomBytes } from 'node:crypto';
import { dirname, join } from 'node:path';
import {
	assertSha256Matches,
	checksumFileContent,
	checksumSidecarPath,
	isBackupName,
	parseChecksumFile,
	sha256Buffer,
	sha256File
} from '../backup-utils';
import type { BackupDriverId, LocalBackupDriverConfig, S3BackupDriverConfig } from './config';

export interface BackupObject {
	name: string;
	bytes: number;
	lastModified: Date | null;
	/** Argument to pass to `npm run db:restore -- ...` */
	ref: string;
	/** Human-readable storage location */
	location: string;
}

export interface BackupDriver {
	readonly id: BackupDriverId;
	exists(name: string): Promise<boolean>;
	store(snapshotPath: string, name: string, sha256: string, bytes: number): Promise<string>;
	list(): Promise<BackupObject[]>;
	download(name: string, destinationPath: string): Promise<{ bytes: number; sha256: string }>;
	remove(name: string): Promise<void>;
}

function assertBackupName(name: string): void {
	if (!isBackupName(name)) {
		throw new Error(`Invalid backup name: ${name}`);
	}
}

function errorMessage(error: unknown): string {
	return error instanceof Error ? error.message : String(error);
}

export class LocalBackupDriver implements BackupDriver {
	readonly id = 'local' as const;
	readonly dir: string;

	constructor(config: LocalBackupDriverConfig) {
		this.dir = config.dir;
	}

	private pathFor(name: string): string {
		return join(this.dir, name);
	}

	exists(name: string): Promise<boolean> {
		assertBackupName(name);
		return Promise.resolve(existsSync(this.pathFor(name)));
	}

	async store(snapshotPath: string, name: string, sha256: string, bytes: number): Promise<string> {
		assertBackupName(name);
		mkdirSync(this.dir, { recursive: true });

		const destination = this.pathFor(name);
		const sidecar = checksumSidecarPath(destination);
		const suffix = `${process.pid}-${randomBytes(4).toString('hex')}`;
		const tempSnapshot = join(this.dir, `.${name}.${suffix}.tmp`);
		const tempSidecar = join(this.dir, `.${name}.${suffix}.sha256.tmp`);

		try {
			copyFileSync(snapshotPath, tempSnapshot);
			writeFileSync(tempSidecar, checksumFileContent(name, sha256));
			renameSync(tempSnapshot, destination);
			renameSync(tempSidecar, sidecar);

			const storedBytes = statSync(destination).size;
			if (storedBytes !== bytes) {
				throw new Error(`expected ${bytes} bytes, wrote ${storedBytes}`);
			}
			const actual = await sha256File(destination);
			assertSha256Matches(sha256, actual, destination);
			return destination;
		} catch (error) {
			rmSync(tempSnapshot, { force: true });
			rmSync(tempSidecar, { force: true });
			rmSync(destination, { force: true });
			rmSync(sidecar, { force: true });
			throw new Error(
				`Local backup verification failed for ${destination}: ${errorMessage(error)}`,
				{ cause: error }
			);
		}
	}

	list(): Promise<BackupObject[]> {
		if (!existsSync(this.dir)) return Promise.resolve([]);
		const items: BackupObject[] = [];
		for (const entry of readdirSync(this.dir, { withFileTypes: true })) {
			if (!entry.isFile() || !isBackupName(entry.name)) continue;
			const fullPath = this.pathFor(entry.name);
			const stats = statSync(fullPath);
			items.push({
				name: entry.name,
				bytes: stats.size,
				lastModified: stats.mtime,
				ref: `local:${entry.name}`,
				location: fullPath
			});
		}
		return Promise.resolve(items);
	}

	async download(
		name: string,
		destinationPath: string
	): Promise<{ bytes: number; sha256: string }> {
		assertBackupName(name);
		const source = this.pathFor(name);
		if (!existsSync(source)) throw new Error(`Backup file not found: ${source}`);

		const sidecar = checksumSidecarPath(source);
		const expected = existsSync(sidecar)
			? parseChecksumFile(readFileSync(sidecar, 'utf8'))
			: undefined;
		if (expected && expected.filename !== name) {
			throw new Error(`Checksum file ${sidecar} refers to ${expected.filename}, not ${name}.`);
		}

		mkdirSync(dirname(destinationPath), { recursive: true });
		copyFileSync(source, destinationPath);
		try {
			const sha256 = await sha256File(destinationPath);
			if (expected) assertSha256Matches(expected.sha256, sha256, source);
			return { bytes: statSync(destinationPath).size, sha256 };
		} catch (error) {
			rmSync(destinationPath, { force: true });
			throw error;
		}
	}

	remove(name: string): Promise<void> {
		assertBackupName(name);
		const destination = this.pathFor(name);
		rmSync(destination, { force: true });
		rmSync(checksumSidecarPath(destination), { force: true });
		return Promise.resolve();
	}
}

function decodeXmlEntities(value: string): string {
	return value.replace(/&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);/g, (_match, entity: string) => {
		switch (entity) {
			case 'amp':
				return '&';
			case 'lt':
				return '<';
			case 'gt':
				return '>';
			case 'quot':
				return '"';
			case 'apos':
				return "'";
			default: {
				const code =
					entity.startsWith('#x') || entity.startsWith('#X')
						? Number.parseInt(entity.slice(2), 16)
						: Number.parseInt(entity.slice(1), 10);
				return Number.isFinite(code) ? String.fromCodePoint(code) : _match;
			}
		}
	});
}

function xmlTagValue(block: string, tag: string): string | undefined {
	const match = new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`).exec(block);
	return match ? decodeXmlEntities(match[1]) : undefined;
}

export class S3BackupDriver implements BackupDriver {
	readonly id = 's3' as const;
	readonly config: S3BackupDriverConfig;
	private readonly aws: AwsClient;

	constructor(config: S3BackupDriverConfig) {
		this.config = config;
		this.aws = new AwsClient({
			accessKeyId: config.accessKeyId,
			secretAccessKey: config.secretAccessKey,
			sessionToken: config.sessionToken,
			service: 's3',
			region: config.region,
			retries: 2,
			initRetryMs: 100
		});
	}

	private buildUrl(key: string, query: Record<string, string> = {}): string {
		const encodedKey = key
			.split('/')
			.filter((segment) => segment.length > 0)
			.map(encodeURIComponent)
			.join('/');
		const { endpoint, bucket, region, forcePathStyle } = this.config;
		let base: string;

		if (endpoint) {
			const url = new URL(endpoint);
			const basePath = url.pathname.replace(/\/+$/, '');
			if (forcePathStyle) {
				base = `${url.protocol}//${url.host}${basePath}/${encodeURIComponent(bucket)}`;
			} else {
				base = `${url.protocol}//${bucket}.${url.hostname}${url.port ? `:${url.port}` : ''}${basePath}`;
			}
		} else if (forcePathStyle) {
			base = `https://s3.${region}.amazonaws.com/${encodeURIComponent(bucket)}`;
		} else {
			base = `https://${bucket}.s3.${region}.amazonaws.com`;
		}

		const url = new URL(encodedKey ? `${base}/${encodedKey}` : base);
		for (const [name, value] of Object.entries(query)) url.searchParams.set(name, value);
		return url.toString();
	}

	private keyUrl(key: string): string {
		const normalized = key.startsWith('/') ? key.slice(1) : key;
		return this.buildUrl(normalized);
	}

	private async request(url: string, init: RequestInit = {}): Promise<Response> {
		try {
			return await this.aws.fetch(url, init);
		} catch (error) {
			throw new Error(`S3 request failed: ${errorMessage(error)}`, { cause: error });
		}
	}

	private async responseError(response: Response, action: string): Promise<Error> {
		let detail = '';
		try {
			const text = (await response.text()).replace(/\s+/g, ' ').trim();
			if (text) detail = `: ${text.slice(0, 300)}`;
		} catch {
			// The response body may not be readable, for example on HEAD requests.
		}
		const status = `${response.status}${response.statusText ? ` ${response.statusText}` : ''}`;
		return new Error(`${action} failed with HTTP ${status}${detail}`);
	}

	private async putObject(key: string, body: Uint8Array | string, contentType: string) {
		const response = await this.request(this.keyUrl(key), {
			method: 'PUT',
			headers: { 'content-type': contentType },
			body: body as BodyInit
		});
		if (!response.ok) throw await this.responseError(response, `Upload of ${key}`);
		await response.arrayBuffer();
	}

	private async deleteKey(key: string): Promise<void> {
		const response = await this.request(this.keyUrl(key), { method: 'DELETE' });
		if (response.status === 404) return;
		if (!response.ok) throw await this.responseError(response, `Delete of ${key}`);
		await response.arrayBuffer();
	}

	private async deleteUploadedKeys(sqliteKey: string, sidecarKey: string): Promise<void> {
		await Promise.all([
			this.deleteKey(sqliteKey).catch(() => undefined),
			this.deleteKey(sidecarKey).catch(() => undefined)
		]);
	}

	async exists(name: string): Promise<boolean> {
		assertBackupName(name);
		const key = this.config.prefix + name;
		const response = await this.request(this.keyUrl(key), { method: 'HEAD' });
		if (response.status === 404) return false;
		if (!response.ok) throw await this.responseError(response, `Check of ${key}`);
		return true;
	}

	async store(snapshotPath: string, name: string, sha256: string, bytes: number): Promise<string> {
		assertBackupName(name);
		const { bucket, prefix } = this.config;
		const key = prefix + name;
		const sidecarKey = `${key}.sha256`;
		const location = `s3://${bucket}/${key}`;
		const snapshot = readFileSync(snapshotPath);
		if (snapshot.length !== bytes) {
			throw new Error(`Snapshot size changed while preparing ${name}.`);
		}

		try {
			await this.putObject(
				sidecarKey,
				checksumFileContent(name, sha256),
				'text/plain; charset=utf-8'
			);
			await this.putObject(key, snapshot, 'application/octet-stream');
		} catch (error) {
			await this.deleteUploadedKeys(key, sidecarKey);
			throw new Error(`S3 upload failed for ${location}: ${errorMessage(error)}`, {
				cause: error
			});
		}

		try {
			await this.verifyUploaded(name, sha256, bytes, snapshot);
		} catch (error) {
			await this.deleteUploadedKeys(key, sidecarKey);
			throw new Error(`Upload verification failed for ${location}: ${errorMessage(error)}`, {
				cause: error
			});
		}

		return location;
	}

	private async verifyUploaded(
		name: string,
		sha256: string,
		bytes: number,
		snapshot: Buffer
	): Promise<void> {
		const { prefix } = this.config;
		const key = prefix + name;
		const sidecarKey = `${key}.sha256`;

		const head = await this.request(this.keyUrl(key), { method: 'HEAD' });
		if (!head.ok) throw await this.responseError(head, `Verification of ${key}`);
		const contentLength = head.headers.get('content-length');
		if (contentLength === null || Number(contentLength) !== bytes) {
			throw new Error(
				`size mismatch (expected ${bytes} bytes, remote reported ${contentLength ?? 'unknown'})`
			);
		}

		const object = await this.request(this.keyUrl(key), { method: 'GET' });
		if (!object.ok) throw await this.responseError(object, `Verification download of ${key}`);
		const downloaded = Buffer.from(await object.arrayBuffer());
		if (downloaded.length !== bytes) {
			throw new Error(`size mismatch (downloaded ${downloaded.length} bytes, expected ${bytes})`);
		}
		assertSha256Matches(sha256, sha256Buffer(downloaded), key);
		if (!downloaded.equals(snapshot)) {
			throw new Error('downloaded content differs from the local snapshot');
		}

		const sidecar = await this.request(this.keyUrl(sidecarKey), { method: 'GET' });
		if (!sidecar.ok)
			throw await this.responseError(sidecar, `Verification download of ${sidecarKey}`);
		const parsed = parseChecksumFile(await sidecar.text());
		if (parsed.filename !== name) {
			throw new Error(`remote checksum refers to ${parsed.filename}, not ${name}`);
		}
		assertSha256Matches(sha256, parsed.sha256, sidecarKey);
	}

	async list(): Promise<BackupObject[]> {
		const { bucket, prefix } = this.config;
		const items: BackupObject[] = [];
		let continuationToken: string | undefined;

		do {
			const query: Record<string, string> = { 'list-type': '2', prefix };
			if (continuationToken) query['continuation-token'] = continuationToken;
			const response = await this.request(this.buildUrl('', query), { method: 'GET' });
			if (!response.ok)
				throw await this.responseError(response, `Listing of s3://${bucket}/${prefix}`);
			const xml = await response.text();

			for (const match of xml.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g)) {
				const block = match[1];
				const key = xmlTagValue(block, 'Key');
				if (!key || !key.startsWith(prefix)) continue;
				const name = key.slice(prefix.length);
				if (!isBackupName(name)) continue;
				const bytes = Number(xmlTagValue(block, 'Size') ?? 0);
				const modifiedRaw = xmlTagValue(block, 'LastModified');
				const modified = modifiedRaw ? new Date(modifiedRaw) : null;
				items.push({
					name,
					bytes: Number.isFinite(bytes) ? bytes : 0,
					lastModified: modified && !Number.isNaN(modified.getTime()) ? modified : null,
					ref: `s3:${key}`,
					location: `s3://${bucket}/${key}`
				});
			}

			const truncated = xmlTagValue(xml, 'IsTruncated')?.trim().toLowerCase() === 'true';
			continuationToken = truncated ? xmlTagValue(xml, 'NextContinuationToken') : undefined;
			if (truncated && !continuationToken) {
				throw new Error('S3 listing was truncated without a continuation token.');
			}
		} while (continuationToken);

		return items;
	}

	async download(
		name: string,
		destinationPath: string
	): Promise<{ bytes: number; sha256: string }> {
		assertBackupName(name);
		const { prefix } = this.config;
		const key = prefix + name;
		const sidecarKey = `${key}.sha256`;

		const sidecar = await this.request(this.keyUrl(sidecarKey), { method: 'GET' });
		if (sidecar.status === 404) {
			throw new Error(`Remote backup checksum not found: s3:${sidecarKey}`);
		}
		if (!sidecar.ok) throw await this.responseError(sidecar, `Download of ${sidecarKey}`);
		const parsed = parseChecksumFile(await sidecar.text());
		if (parsed.filename !== name) {
			throw new Error(`Remote checksum refers to ${parsed.filename}, not ${name}.`);
		}

		const object = await this.request(this.keyUrl(key), { method: 'GET' });
		if (object.status === 404) throw new Error(`Remote backup not found: s3:${key}`);
		if (!object.ok) throw await this.responseError(object, `Download of ${key}`);
		const body = Buffer.from(await object.arrayBuffer());
		const actual = sha256Buffer(body);
		assertSha256Matches(parsed.sha256, actual, `s3:${key}`);

		mkdirSync(dirname(destinationPath), { recursive: true });
		writeFileSync(destinationPath, body);
		return { bytes: body.length, sha256: actual };
	}

	async remove(name: string): Promise<void> {
		assertBackupName(name);
		const key = this.config.prefix + name;
		await Promise.all([this.deleteKey(key), this.deleteKey(`${key}.sha256`)]);
	}
}

export function createDriver(config: LocalBackupDriverConfig | S3BackupDriverConfig): BackupDriver {
	return config.id === 'local' ? new LocalBackupDriver(config) : new S3BackupDriver(config);
}
