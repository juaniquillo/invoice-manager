import Database from 'better-sqlite3';
import { createHash } from 'node:crypto';
import { createReadStream, existsSync, mkdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';

export interface BackupResult {
	path: string;
	bytes: number;
	sha256: string;
}

/** Backup filenames produced by the backup scripts. Safety backups use another prefix. */
export const BACKUP_NAME_PATTERN = /^invoices-\d{8}-\d{6}(?:-\d+)?\.sqlite$/;

export function isBackupName(name: string): boolean {
	return BACKUP_NAME_PATTERN.test(name);
}

/** Backups live next to the database by default (data/backups) or in BACKUP_DIR. */
export function resolveBackupDir(
	databasePath: string,
	env: NodeJS.ProcessEnv = process.env
): string {
	const configured = env.BACKUP_DIR?.trim();
	return resolve(configured || join(dirname(databasePath), 'backups'));
}

function pad(value: number): string {
	return String(value).padStart(2, '0');
}

/** Local timestamp such as 20261221-153045 for backup filenames. */
export function backupTimestamp(date = new Date()): string {
	return (
		`${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-` +
		`${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`
	);
}

/** Chronological ordering key for names such as invoices-20261221-153045-2.sqlite. */
export function backupNameSortKey(name: string): number {
	const match = /^invoices-(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})(\d{2})(?:-(\d+))?\.sqlite$/.exec(
		name
	);
	if (!match) return 0;
	const [, year, month, day, hour, minute, second, counter] = match;
	const timestamp = Date.UTC(
		Number(year),
		Number(month) - 1,
		Number(day),
		Number(hour),
		Number(minute),
		Number(second)
	);
	return timestamp * 1000 + Number(counter || 1);
}

export function formatBytes(bytes: number): string {
	if (bytes < 1024) return `${bytes} B`;
	if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
	return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function checksumSidecarPath(filePath: string): string {
	return `${filePath}.sha256`;
}

export function checksumFileContent(filename: string, sha256: string): string {
	return `${sha256}  ${filename}\n`;
}

export function parseChecksumFile(content: string): { sha256: string; filename: string } {
	const line = content
		.split(/\r?\n/)
		.map((entry) => entry.trim())
		.find((entry) => entry.length > 0);
	if (!line) throw new Error('Checksum file is empty.');
	const match = /^([a-fA-F0-9]{64})\s+\*?(.+)$/.exec(line);
	if (!match) throw new Error('Checksum file is not in sha256sum format.');
	return { sha256: match[1].toLowerCase(), filename: match[2].trim() };
}

export function assertSha256Matches(expected: string, actual: string, label: string): void {
	if (expected.toLowerCase() !== actual.toLowerCase()) {
		throw new Error(`Checksum mismatch for ${label}.`);
	}
}

export async function sha256File(filePath: string): Promise<string> {
	const hash = createHash('sha256');
	const stream: AsyncIterable<Buffer> = createReadStream(filePath);
	for await (const chunk of stream) {
		hash.update(chunk);
	}
	return hash.digest('hex');
}

export function sha256Buffer(data: Uint8Array | string): string {
	return createHash('sha256').update(data).digest('hex');
}

export function writeChecksumSidecar(filePath: string, sha256: string): void {
	writeFileSync(checksumSidecarPath(filePath), checksumFileContent(basename(filePath), sha256));
}

/**
 * Verifies a local file against its `.sha256` sidecar when one exists.
 * Older backups created before sidecars were introduced remain restorable.
 */
export async function verifyLocalChecksum(
	filePath: string
): Promise<{ verified: boolean; sha256: string }> {
	const actual = await sha256File(filePath);
	const sidecar = checksumSidecarPath(filePath);
	if (!existsSync(sidecar)) return { verified: false, sha256: actual };

	const parsed = parseChecksumFile(readFileSync(sidecar, 'utf8'));
	const expectedName = basename(filePath);
	if (parsed.filename !== expectedName) {
		throw new Error(`Checksum file ${sidecar} refers to ${parsed.filename}, not ${expectedName}.`);
	}
	assertSha256Matches(parsed.sha256, actual, filePath);
	return { verified: true, sha256: actual };
}

function removeSnapshotFiles(destination: string): void {
	for (const suffix of ['', '-wal', '-shm', '-journal', '.sha256']) {
		rmSync(`${destination}${suffix}`, { force: true });
	}
}

/**
 * Writes a WAL-safe SQLite snapshot to an exact destination path and checks its
 * integrity. Existing destination files are replaced.
 */
export async function createSqliteSnapshot(
	databasePath: string,
	destination: string
): Promise<number> {
	if (!existsSync(databasePath)) {
		throw new Error(`Database file not found: ${databasePath}`);
	}

	mkdirSync(dirname(destination), { recursive: true });
	removeSnapshotFiles(destination);

	const source = new Database(databasePath, { readonly: true, fileMustExist: true });
	try {
		await source.backup(destination);
	} catch (error) {
		removeSnapshotFiles(destination);
		throw error;
	} finally {
		source.close();
	}

	try {
		const copy = new Database(destination, { readonly: true, fileMustExist: true });
		try {
			const integrity = copy.pragma('integrity_check', { simple: true }) as string;
			if (integrity !== 'ok') {
				throw new Error(`Backup integrity check failed for ${destination}.`);
			}
		} finally {
			copy.close();
		}
	} catch (error) {
		removeSnapshotFiles(destination);
		throw error;
	}

	for (const suffix of ['-wal', '-shm', '-journal']) {
		rmSync(`${destination}${suffix}`, { force: true });
	}
	return statSync(destination).size;
}

/**
 * Creates a WAL-safe SQLite backup using SQLite's online backup API, verifies
 * the resulting copy, and writes a SHA-256 sidecar before returning it.
 */
export async function createSqliteBackup(
	databasePath: string,
	backupDir: string,
	prefix = 'invoices'
): Promise<BackupResult> {
	if (!existsSync(databasePath)) {
		throw new Error(`Database file not found: ${databasePath}`);
	}

	mkdirSync(backupDir, { recursive: true });

	const stamp = backupTimestamp();
	let destination = join(backupDir, `${prefix}-${stamp}.sqlite`);
	let counter = 2;
	while (existsSync(destination)) {
		destination = join(backupDir, `${prefix}-${stamp}-${counter}.sqlite`);
		counter += 1;
	}

	try {
		await createSqliteSnapshot(databasePath, destination);
		const bytes = statSync(destination).size;
		const sha256 = await sha256File(destination);
		writeChecksumSidecar(destination, sha256);
		return { path: destination, bytes, sha256 };
	} catch (error) {
		rmSync(destination, { force: true });
		rmSync(checksumSidecarPath(destination), { force: true });
		throw error;
	}
}
