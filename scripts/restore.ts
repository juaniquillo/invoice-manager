import Database from 'better-sqlite3';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { resolveDatabasePath } from '../src/lib/server/db/client';
import { loadS3DriverConfig } from './backup/config';
import { createDriver } from './backup/drivers';
import {
	createSqliteBackup,
	formatBytes,
	isBackupName,
	resolveBackupDir,
	verifyLocalChecksum
} from './backup-utils';
import { loadProjectEnv } from './load-env';

loadProjectEnv();

const REQUIRED_TABLES = [
	'settings',
	'admin_users',
	'sessions',
	'clients',
	'invoices',
	'invoice_items',
	'__drizzle_migrations'
];

const USAGE = `Usage: npm run db:restore -- <source> [--yes]

<source> can be:
  - a path to a local backup file
  - local:<backup-name> listed by npm run db:backups
  - s3:<key> listed by npm run db:backups

Restores a backup into the configured database (DATABASE_PATH or data/invoices.sqlite).
Stop the server before restoring. A safety backup of the current database is created first.
Use --yes to skip the confirmation prompt.`;

function sameFilePath(first: string, second: string): boolean {
	return resolve(first).toLowerCase() === resolve(second).toLowerCase();
}

function validateBackup(backupPath: string): { bytes: number } {
	if (!existsSync(backupPath)) {
		throw new Error(`Backup file not found: ${backupPath}`);
	}

	const stats = statSync(backupPath);
	if (!stats.isFile()) {
		throw new Error(`Backup path is not a file: ${backupPath}`);
	}

	const database = new Database(backupPath, { readonly: true, fileMustExist: true });
	try {
		const integrity = database.pragma('integrity_check', { simple: true }) as string;
		if (integrity !== 'ok') {
			throw new Error(`Backup failed SQLite integrity check: ${integrity}`);
		}

		const foreignKeyIssues = database.pragma('foreign_key_check') as unknown[];
		if (foreignKeyIssues.length > 0) {
			throw new Error('Backup contains foreign-key inconsistencies.');
		}

		const rows = database.prepare("select name from sqlite_master where type = 'table'").all() as {
			name: string;
		}[];
		const tables = new Set(rows.map((row) => row.name));
		const missing = REQUIRED_TABLES.filter((table) => !tables.has(table));
		if (missing.length > 0) {
			throw new Error(`Backup is missing required table(s): ${missing.join(', ')}.`);
		}
	} finally {
		database.close();
		for (const suffix of ['-wal', '-shm']) {
			rmSync(`${backupPath}${suffix}`, { force: true });
		}
	}

	return { bytes: stats.size };
}

async function confirmRestore(databasePath: string, label: string): Promise<boolean> {
	const readline = createInterface({ input: process.stdin, output: process.stdout });
	try {
		const answer = await readline.question(
			`Restore ${label} over ${databasePath}? This replaces the current database. Type yes to continue: `
		);
		return answer.trim().toLowerCase() === 'yes';
	} finally {
		readline.close();
	}
}

interface ResolvedSource {
	path: string;
	label: string;
	checksumVerified: boolean;
}

async function resolveRestoreSource(
	input: string,
	databasePath: string,
	tempDirs: string[]
): Promise<ResolvedSource> {
	if (input.startsWith('s3:')) {
		const rawKey = input.slice(3).trim();
		if (!rawKey) throw new Error('Missing S3 backup key.');
		const config = loadS3DriverConfig();
		const key = rawKey.startsWith(config.prefix) ? rawKey : `${config.prefix}${rawKey}`;
		if (!key.startsWith(config.prefix)) {
			throw new Error(`S3 backup key must start with the configured prefix "${config.prefix}".`);
		}
		const name = key.slice(config.prefix.length);
		if (name.includes('/') || !isBackupName(name)) {
			throw new Error(
				`Invalid S3 backup key "${rawKey}". Use a reference listed by npm run db:backups.`
			);
		}

		const driver = createDriver(config);
		const tempDir = mkdtempSync(join(tmpdir(), 'invoice-manager-restore-'));
		tempDirs.push(tempDir);
		const destination = join(tempDir, name);
		const downloaded = await driver.download(name, destination);
		console.log(`Downloaded s3:${key} (${formatBytes(downloaded.bytes)})`);
		return { path: destination, label: `s3:${key}`, checksumVerified: true };
	}

	if (input.startsWith('local:')) {
		const name = input.slice('local:'.length).trim();
		if (!isBackupName(name)) {
			throw new Error(`Invalid local backup name "${name}".`);
		}
		const backupDir = resolveBackupDir(databasePath);
		return {
			path: join(backupDir, name),
			label: `local:${name}`,
			checksumVerified: false
		};
	}

	return { path: resolve(input), label: input, checksumVerified: false };
}

async function main(): Promise<void> {
	const tempDirs: string[] = [];
	try {
		const args = process.argv.slice(2);
		const confirmed = args.includes('--yes');
		const positional = args.filter((arg) => arg !== '--yes');

		if (positional.length !== 1) {
			console.error(USAGE);
			process.exitCode = 1;
			return;
		}

		const databasePath = resolveDatabasePath();
		const resolved = await resolveRestoreSource(positional[0], databasePath, tempDirs);
		const backupPath = resolved.path;

		if (sameFilePath(backupPath, databasePath)) {
			throw new Error('Restore source and target are the same database file.');
		}

		if (!existsSync(backupPath)) {
			throw new Error(`Backup file not found: ${backupPath}`);
		}
		if (!resolved.checksumVerified) {
			resolved.checksumVerified = (await verifyLocalChecksum(backupPath)).verified;
		}

		const backupInfo = validateBackup(backupPath);
		console.log(`Backup verified: ${resolved.label} (${formatBytes(backupInfo.bytes)})`);
		if (resolved.checksumVerified) {
			console.log('Backup checksum verified.');
		}

		if (!confirmed) {
			const proceed = await confirmRestore(databasePath, resolved.label);
			if (!proceed) {
				console.log('Restore cancelled.');
				return;
			}
		}

		const backupDir = resolveBackupDir(databasePath);
		if (existsSync(databasePath)) {
			const safety = await createSqliteBackup(databasePath, backupDir, 'pre-restore');
			console.log(`Safety backup created: ${safety.path} (${formatBytes(safety.bytes)})`);
		}

		mkdirSync(dirname(databasePath), { recursive: true });
		copyFileSync(backupPath, databasePath);
		for (const suffix of ['-wal', '-shm', '-journal']) {
			rmSync(`${databasePath}${suffix}`, { force: true });
		}

		const restored = new Database(databasePath, { readonly: true, fileMustExist: true });
		let integrity: string;
		try {
			integrity = restored.pragma('integrity_check', { simple: true }) as string;
		} finally {
			restored.close();
			for (const suffix of ['-wal', '-shm']) {
				rmSync(`${databasePath}${suffix}`, { force: true });
			}
		}
		if (integrity !== 'ok') {
			throw new Error(`Restored database failed integrity check: ${integrity}`);
		}

		console.log(`Restored database: ${databasePath}`);
		console.log('Start the server again after restoring.');
	} finally {
		for (const dir of tempDirs) {
			rmSync(dir, { recursive: true, force: true });
		}
	}
}

main().catch((error: unknown) => {
	console.error(error instanceof Error ? error.message : String(error));
	process.exitCode = 1;
});
