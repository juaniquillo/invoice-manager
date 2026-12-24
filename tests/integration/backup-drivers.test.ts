import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { afterEach, test } from 'node:test';
import Database from 'better-sqlite3';
import {
	assertSha256Matches,
	checksumSidecarPath,
	parseChecksumFile,
	sha256Buffer
} from '../../scripts/backup-utils';
import { createTempDir, runTsxScriptAsync, setupTestDatabase, type TestDatabase } from './helpers';

const tempDirectories: string[] = [];

function makeDatabase(): { rootDir: string; database: TestDatabase } {
	const rootDir = createTempDir('invoice-backup-driver-test');
	tempDirectories.push(rootDir);
	return { rootDir, database: setupTestDatabase(rootDir) };
}

function clientName(databasePath: string): string {
	const db = new Database(databasePath, { readonly: true });
	try {
		return (db.prepare('select name from clients where id = 1').get() as { name: string }).name;
	} finally {
		db.close();
	}
}

function setClientName(databasePath: string, name: string): void {
	const db = new Database(databasePath);
	try {
		db.prepare('update clients set name = ? where id = 1').run(name);
	} finally {
		db.close();
	}
}

function runBackup(env: Record<string, string | undefined>) {
	return runTsxScriptAsync('scripts/backup.ts', env);
}

function runBackupsList(env: Record<string, string | undefined>) {
	return runTsxScriptAsync('scripts/backups.ts', env);
}

function runRestore(
	databasePath: string,
	source: string,
	env: Record<string, string | undefined> = {}
) {
	return runTsxScriptAsync(
		'scripts/restore.ts',
		{ DATABASE_PATH: databasePath, ...env },
		{ args: [source, '--yes'] }
	);
}

function backupPathFrom(stdout: string): string {
	const match = stdout.match(/Backup created: (.+\.sqlite)/);
	assert.ok(match, `No backup path in output:\n${stdout}`);
	return match[1].trim();
}

function uploadedKeyFrom(stdout: string): string {
	const match = stdout.match(/Backup uploaded: s3:\/\/[^/]+\/(\S+?) \(/);
	assert.ok(match, `No uploaded key in output:\n${stdout}`);
	return match[1].trim();
}

interface FakeS3Object {
	body: Buffer;
	lastModified: Date;
}

interface FakeS3 {
	endpoint: string;
	objects: Map<string, FakeS3Object>;
	requests: Array<{ method: string; path: string; authorization: string }>;
	tamperGet?: (key: string, body: Buffer) => Buffer;
	close: () => Promise<void>;
}

function escapeXml(value: string): string {
	return value
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;')
		.replaceAll("'", '&apos;');
}

async function readRequestBody(req: IncomingMessage): Promise<Buffer> {
	const chunks: Buffer[] = [];
	const stream: AsyncIterable<Buffer | string> = req;
	for await (const chunk of stream) {
		chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
	}
	return Buffer.concat(chunks);
}

async function startFakeS3(bucket: string): Promise<FakeS3> {
	const objects = new Map<string, FakeS3Object>();
	const requests: FakeS3['requests'] = [];
	const fake: FakeS3 = {
		endpoint: '',
		objects,
		requests,
		close: () => Promise.resolve()
	};

	async function handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
		const method = req.method ?? 'GET';
		const url = new URL(req.url ?? '/', 'http://localhost');
		const authorization = req.headers.authorization ?? '';
		requests.push({
			method,
			path: `${url.pathname}${url.search}`,
			authorization
		});

		if (
			!authorization.startsWith('AWS4-HMAC-SHA256 ') ||
			!authorization.includes('Credential=test-access/') ||
			!authorization.includes('/s3/aws4_request')
		) {
			res.writeHead(403, { 'content-type': 'application/xml' });
			res.end('<Error><Code>AccessDenied</Code></Error>');
			return;
		}

		const rawPath = url.pathname.replace(/^\/+/, '');
		const slashIndex = rawPath.indexOf('/');
		const rawBucket = slashIndex === -1 ? rawPath : rawPath.slice(0, slashIndex);
		const rawKey = slashIndex === -1 ? '' : rawPath.slice(slashIndex + 1);
		if (decodeURIComponent(rawBucket) !== bucket) {
			res.writeHead(404, { 'content-type': 'application/xml' });
			res.end('<Error><Code>NoSuchBucket</Code></Error>');
			return;
		}
		const key = rawKey
			.split('/')
			.filter((segment) => segment.length > 0)
			.map(decodeURIComponent)
			.join('/');

		if (method === 'GET' && key === '' && url.searchParams.get('list-type') === '2') {
			const prefix = url.searchParams.get('prefix') ?? '';
			const entries = [...objects.entries()]
				.filter(([objectKey]) => objectKey.startsWith(prefix))
				.sort(([a], [b]) => a.localeCompare(b));
			const contents = entries
				.map(([objectKey, object]) => {
					const etag = createHash('md5').update(object.body).digest('hex');
					return (
						`<Contents><Key>${escapeXml(objectKey)}</Key>` +
						`<LastModified>${object.lastModified.toISOString()}</LastModified>` +
						`<ETag>"${etag}"</ETag><Size>${object.body.length}</Size>` +
						'<StorageClass>STANDARD</StorageClass></Contents>'
					);
				})
				.join('');
			const xml =
				'<?xml version="1.0" encoding="UTF-8"?>' +
				'<ListBucketResult xmlns="http://s3.amazonaws.com/doc/2006-03-01/">' +
				`<Name>${escapeXml(bucket)}</Name><Prefix>${escapeXml(prefix)}</Prefix>` +
				`<KeyCount>${entries.length}</KeyCount><MaxKeys>1000</MaxKeys>` +
				`<IsTruncated>false</IsTruncated>${contents}</ListBucketResult>`;
			const body = Buffer.from(xml);
			res.writeHead(200, {
				'content-type': 'application/xml',
				'content-length': String(body.length)
			});
			res.end(body);
			return;
		}

		if (method === 'PUT') {
			const body = await readRequestBody(req);
			objects.set(key, { body, lastModified: new Date() });
			res.writeHead(200, { 'content-length': '0' });
			res.end();
			return;
		}

		if (method === 'DELETE') {
			objects.delete(key);
			res.writeHead(204);
			res.end();
			return;
		}

		if (method === 'GET' || method === 'HEAD') {
			const object = objects.get(key);
			if (!object) {
				res.writeHead(404, { 'content-type': 'application/xml' });
				res.end(method === 'GET' ? '<Error><Code>NoSuchKey</Code></Error>' : undefined);
				return;
			}
			const body =
				method === 'GET' && fake.tamperGet ? fake.tamperGet(key, object.body) : object.body;
			res.writeHead(200, {
				'content-type': 'application/octet-stream',
				'content-length': String(body.length)
			});
			res.end(method === 'HEAD' ? undefined : body);
			return;
		}

		res.writeHead(405);
		res.end();
	}

	const server = createServer((req, res) => {
		void handle(req, res).catch((error: unknown) => {
			res.writeHead(500, { 'content-type': 'text/plain' });
			res.end(error instanceof Error ? error.message : String(error));
		});
	});
	await new Promise<void>((resolvePromise, rejectPromise) => {
		server.once('error', rejectPromise);
		server.listen(0, '127.0.0.1', () => resolvePromise());
	});
	const address = server.address();
	assert.ok(address && typeof address === 'object');
	fake.endpoint = `http://127.0.0.1:${address.port}`;
	fake.close = async () => {
		await new Promise<void>((resolvePromise, rejectPromise) => {
			server.close((error) => (error ? rejectPromise(error) : resolvePromise()));
			server.closeAllConnections();
		});
	};
	return fake;
}

function s3Env(fake: FakeS3, extra: Record<string, string | undefined> = {}) {
	return {
		S3_ENDPOINT: fake.endpoint,
		S3_REGION: 'auto',
		S3_BUCKET: 'test-bucket',
		S3_ACCESS_KEY_ID: 'test-access',
		S3_SECRET_ACCESS_KEY: 'test-secret',
		S3_PREFIX: 'backups/',
		...extra
	};
}

afterEach(() => {
	while (tempDirectories.length > 0) {
		const dir = tempDirectories.pop();
		if (dir) rmSync(dir, { recursive: true, force: true });
	}
});

test('local backups write checksums, enforce them, and prune old copies', async () => {
	const { database } = makeDatabase();
	const originalName = clientName(database.databasePath);

	const first = await runBackup({ DATABASE_PATH: database.databasePath, BACKUP_KEEP: '2' });
	assert.equal(first.status, 0, first.stderr || first.stdout);
	const firstPath = backupPathFrom(first.stdout);
	assert.match(first.stdout, /SHA-256: [a-f0-9]{64}/);
	const sidecarPath = checksumSidecarPath(firstPath);
	assert.equal(existsSync(sidecarPath), true);
	const expectedHash = createHash('sha256').update(readFileSync(firstPath)).digest('hex');
	assert.equal(parseChecksumFile(readFileSync(sidecarPath, 'utf8')).sha256, expectedHash);

	const second = await runBackup({ DATABASE_PATH: database.databasePath, BACKUP_KEEP: '2' });
	assert.equal(second.status, 0, second.stderr || second.stdout);
	const third = await runBackup({ DATABASE_PATH: database.databasePath, BACKUP_KEEP: '2' });
	assert.equal(third.status, 0, third.stderr || third.stdout);
	const thirdPath = backupPathFrom(third.stdout);

	const files = readdirSync(database.backupDir);
	assert.equal(files.filter((name) => name.endsWith('.sqlite')).length, 2);
	assert.equal(files.filter((name) => name.endsWith('.sqlite.sha256')).length, 2);
	assert.equal(existsSync(firstPath), false);
	assert.equal(existsSync(sidecarPath), false);
	assert.equal(existsSync(thirdPath), true);
	assert.match(third.stdout, /Pruned old local backup:/);

	setClientName(database.databasePath, 'Changed After Backup');
	const restorable = backupPathFrom(third.stdout);
	const restored = await runRestore(database.databasePath, restorable);
	assert.equal(restored.status, 0, restored.stderr || restored.stdout);
	assert.match(restored.stdout, /Backup checksum verified\./);
	assert.equal(clientName(database.databasePath), originalName);
});

test('local restore rejects a file that no longer matches its checksum', async () => {
	const { database } = makeDatabase();
	const backup = await runBackup({ DATABASE_PATH: database.databasePath });
	assert.equal(backup.status, 0, backup.stderr || backup.stdout);
	const backupPath = backupPathFrom(backup.stdout);
	assert.equal(existsSync(checksumSidecarPath(backupPath)), true);

	setClientName(database.databasePath, 'Current Data');
	writeFileSync(backupPath, Buffer.concat([readFileSync(backupPath), Buffer.from('tampered')]));

	const restored = await runRestore(database.databasePath, backupPath);
	assert.notEqual(restored.status, 0);
	assert.match(restored.stderr + restored.stdout, /Checksum mismatch/);
	assert.equal(clientName(database.databasePath), 'Current Data');
});

test('older local backups without a checksum sidecar remain restorable', async () => {
	const { database } = makeDatabase();
	setClientName(database.databasePath, 'Legacy Snapshot');
	const backup = await runBackup({ DATABASE_PATH: database.databasePath });
	assert.equal(backup.status, 0, backup.stderr || backup.stdout);
	const backupPath = backupPathFrom(backup.stdout);
	rmSync(checksumSidecarPath(backupPath));

	setClientName(database.databasePath, 'Current Data');
	const restored = await runRestore(database.databasePath, backupPath);
	assert.equal(restored.status, 0, restored.stderr || restored.stdout);
	assert.equal(clientName(database.databasePath), 'Legacy Snapshot');
	assert.doesNotMatch(restored.stdout, /Backup checksum verified\./);
});

test('S3-compatible backups upload, verify, list, prune, and restore', async () => {
	const { database } = makeDatabase();
	const fake = await startFakeS3('test-bucket');
	try {
		const baseEnv = {
			DATABASE_PATH: database.databasePath,
			BACKUP_DRIVERS: 'local,s3',
			BACKUP_KEEP: '2',
			...s3Env(fake)
		};

		setClientName(database.databasePath, 'First Remote Snapshot');
		const first = await runBackup(baseEnv);
		assert.equal(first.status, 0, first.stderr || first.stdout);
		const firstKey = uploadedKeyFrom(first.stdout);
		assert.match(firstKey, /^backups\/invoices-\d{8}-\d{6}(?:-\d+)?\.sqlite$/);
		assert.match(first.stdout, /Backup created: .+\.sqlite/);
		assert.match(first.stdout, /SHA-256: [a-f0-9]{64}/);

		const uploaded = fake.objects.get(firstKey);
		assert.ok(uploaded, 'SQLite backup object was not uploaded.');
		const sidecar = fake.objects.get(`${firstKey}.sha256`);
		assert.ok(sidecar, 'Checksum sidecar was not uploaded.');
		const parsedSidecar = parseChecksumFile(sidecar.body.toString('utf8'));
		assert.equal(parsedSidecar.filename, firstKey.split('/').pop());
		assertSha256Matches(parsedSidecar.sha256, sha256Buffer(uploaded.body), firstKey);

		setClientName(database.databasePath, 'Second Remote Snapshot');
		const second = await runBackup(baseEnv);
		assert.equal(second.status, 0, second.stderr || second.stdout);
		const secondKey = uploadedKeyFrom(second.stdout);

		setClientName(database.databasePath, 'Third Remote Snapshot');
		const third = await runBackup(baseEnv);
		assert.equal(third.status, 0, third.stderr || third.stdout);
		const thirdKey = uploadedKeyFrom(third.stdout);

		assert.equal(fake.objects.has(firstKey), false);
		assert.equal(fake.objects.has(`${firstKey}.sha256`), false);
		assert.equal(fake.objects.has(secondKey), true);
		assert.equal(fake.objects.has(thirdKey), true);
		assert.equal([...fake.objects.keys()].filter((key) => key.endsWith('.sqlite')).length, 2);
		assert.equal(
			[...fake.objects.keys()].filter((key) => key.endsWith('.sqlite.sha256')).length,
			2
		);
		assert.match(third.stdout, /Pruned old s3 backup:/);
		assert.equal(
			readdirSync(database.backupDir).filter((name) => name.endsWith('.sqlite')).length,
			2
		);

		const listed = await runBackupsList(baseEnv);
		assert.equal(listed.status, 0, listed.stderr || listed.stdout);
		assert.match(listed.stdout, /^local:/m);
		assert.match(listed.stdout, /^s3:/m);
		assert.match(
			listed.stdout,
			new RegExp(`s3:${secondKey.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`)
		);
		assert.doesNotMatch(listed.stdout, new RegExp(firstKey.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));

		setClientName(database.databasePath, 'Current Unrestored Data');
		const restored = await runRestore(database.databasePath, `s3:${secondKey}`, s3Env(fake));
		assert.equal(restored.status, 0, restored.stderr || restored.stdout);
		assert.match(restored.stdout, /Downloaded s3:backups\//);
		assert.match(restored.stdout, /Backup checksum verified\./);
		assert.match(restored.stdout, /Safety backup created:/);
		assert.match(restored.stdout, /Restored database:/);
		assert.equal(clientName(database.databasePath), 'Second Remote Snapshot');

		// Remote objects with modified bytes must be rejected before touching the database.
		const thirdObject = fake.objects.get(thirdKey);
		assert.ok(thirdObject);
		const tampered = Buffer.from(thirdObject.body);
		tampered[0] = tampered[0] ^ 0xff;
		thirdObject.body = tampered;
		const rejected = await runRestore(database.databasePath, `s3:${thirdKey}`, s3Env(fake));
		assert.notEqual(rejected.status, 0);
		assert.match(rejected.stderr + rejected.stdout, /Checksum mismatch/);
		assert.equal(clientName(database.databasePath), 'Second Remote Snapshot');

		const putRequests = fake.requests.filter((request) => request.method === 'PUT');
		assert.ok(putRequests.length > 0);
		for (const request of fake.requests) {
			assert.match(
				request.authorization,
				/^AWS4-HMAC-SHA256 Credential=test-access\/\d{8}\/auto\/s3\/aws4_request/
			);
		}
	} finally {
		await fake.close();
	}
});

test('failed S3 upload verification removes unverified objects and exits nonzero', async () => {
	const { database } = makeDatabase();
	const fake = await startFakeS3('test-bucket');
	try {
		fake.tamperGet = (key, body) => {
			if (!key.endsWith('.sqlite')) return body;
			const copy = Buffer.from(body);
			if (copy.length > 0) copy[0] = copy[0] ^ 0xff;
			return copy;
		};

		const backup = await runBackup({
			DATABASE_PATH: database.databasePath,
			BACKUP_DRIVERS: 's3',
			...s3Env(fake)
		});
		assert.notEqual(backup.status, 0);
		assert.match(backup.stderr + backup.stdout, /Upload verification failed/);
		assert.doesNotMatch(backup.stdout, /Backup uploaded:/);
		assert.equal(fake.objects.size, 0, 'Unverified remote objects should be removed.');
	} finally {
		await fake.close();
	}
});

test('missing S3 configuration fails clearly without creating local backups', async () => {
	const { database } = makeDatabase();
	const backup = await runBackup({
		DATABASE_PATH: database.databasePath,
		BACKUP_DRIVERS: 's3',
		BACKUP_DIR: database.backupDir
	});
	assert.notEqual(backup.status, 0);
	assert.match(backup.stderr + backup.stdout, /missing required environment variable/i);
	assert.match(backup.stderr + backup.stdout, /S3_BUCKET/);
	assert.equal(existsSync(database.backupDir), false);
});
