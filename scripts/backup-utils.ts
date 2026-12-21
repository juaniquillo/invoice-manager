import Database from 'better-sqlite3';
import { existsSync, mkdirSync, rmSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

export interface BackupResult {
	path: string;
	bytes: number;
}

/** Backups live next to the database by default (data/backups) or in BACKUP_DIR. */
export function resolveBackupDir(databasePath: string): string {
	const configured = process.env.BACKUP_DIR?.trim();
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

export function formatBytes(bytes: number): string {
	if (bytes < 1024) return `${bytes} B`;
	if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
	return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Creates a WAL-safe SQLite backup using SQLite's online backup API and verifies
 * the resulting copy before returning it.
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

	const source = new Database(databasePath, { readonly: true, fileMustExist: true });
	try {
		await source.backup(destination);
	} catch (error) {
		rmSync(destination, { force: true });
		throw error;
	} finally {
		source.close();
	}

	const copy = new Database(destination, { readonly: true, fileMustExist: true });
	try {
		const integrity = copy.pragma('integrity_check', { simple: true }) as string;
		if (integrity !== 'ok') {
			rmSync(destination, { force: true });
			throw new Error(`Backup integrity check failed for ${destination}.`);
		}
	} finally {
		copy.close();
		for (const suffix of ['-wal', '-shm']) {
			rmSync(`${destination}${suffix}`, { force: true });
		}
	}

	return { path: destination, bytes: statSync(destination).size };
}
