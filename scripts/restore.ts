import Database from 'better-sqlite3';
import { copyFileSync, existsSync, mkdirSync, rmSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { resolveDatabasePath } from '../src/lib/server/db/client';
import { createSqliteBackup, formatBytes, resolveBackupDir } from './backup-utils';

const REQUIRED_TABLES = [
	'settings',
	'admin_users',
	'sessions',
	'clients',
	'invoices',
	'invoice_items',
	'__drizzle_migrations'
];

const USAGE = `Usage: npm run db:restore -- <backup-file> [--yes]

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

async function confirmRestore(databasePath: string, backupPath: string): Promise<boolean> {
	const readline = createInterface({ input: process.stdin, output: process.stdout });
	try {
		const answer = await readline.question(
			`Restore ${backupPath} over ${databasePath}? This replaces the current database. Type yes to continue: `
		);
		return answer.trim().toLowerCase() === 'yes';
	} finally {
		readline.close();
	}
}

async function main(): Promise<void> {
	const args = process.argv.slice(2);
	const confirmed = args.includes('--yes');
	const positional = args.filter((arg) => arg !== '--yes');

	if (positional.length !== 1) {
		console.error(USAGE);
		process.exitCode = 1;
		return;
	}

	const backupPath = resolve(positional[0]);
	const databasePath = resolveDatabasePath();

	if (sameFilePath(backupPath, databasePath)) {
		throw new Error('Restore source and target are the same database file.');
	}

	const backupInfo = validateBackup(backupPath);
	console.log(`Backup verified: ${backupPath} (${formatBytes(backupInfo.bytes)})`);

	if (!confirmed) {
		const proceed = await confirmRestore(databasePath, backupPath);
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
}

main().catch((error: unknown) => {
	console.error(error instanceof Error ? error.message : String(error));
	process.exitCode = 1;
});
