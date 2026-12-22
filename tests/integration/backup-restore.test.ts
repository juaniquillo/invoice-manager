import assert from 'node:assert/strict';
import { existsSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, test } from 'node:test';
import Database from 'better-sqlite3';
import { createTempDir, runTsxScript, setupTestDatabase, type TestDatabase } from './helpers';

const tempDirectories: string[] = [];

function makeDatabase(): { rootDir: string; database: TestDatabase } {
	const rootDir = createTempDir('invoice-backup-test');
	tempDirectories.push(rootDir);
	return { rootDir, database: setupTestDatabase(rootDir) };
}

function runBackup(env: Record<string, string>) {
	return runTsxScript('scripts/backup.ts', env);
}

function runRestore(
	databasePath: string,
	args: string[],
	options: { input?: string; env?: Record<string, string> } = {}
) {
	return runTsxScript(
		'scripts/restore.ts',
		{ DATABASE_PATH: databasePath, ...options.env },
		{ input: options.input, args }
	);
}

function backupPathFrom(stdout: string): string {
	const match = stdout.match(/Backup created: (.+\.sqlite)/);
	assert.ok(match, `No backup path in output:\n${stdout}`);
	return match[1].trim();
}

function clientName(databasePath: string): string {
	const db = new Database(databasePath, { readonly: true });
	try {
		return (db.prepare('select name from clients where id = 1').get() as { name: string }).name;
	} finally {
		db.close();
	}
}

afterEach(() => {
	while (tempDirectories.length > 0) {
		const dir = tempDirectories.pop();
		if (dir) rmSync(dir, { recursive: true, force: true });
	}
});

test('backup captures committed WAL data and creates verified standalone files', () => {
	const { rootDir, database } = makeDatabase();
	// Keep the writer open so the committed changes stay in WAL while the backup runs.
	const writer = new Database(database.databasePath);
	try {
		writer.prepare("update clients set name = 'WAL Client' where id = 1").run();
		writer
			.prepare(
				"insert into invoices (client_id, status, issue_date, due_date_label, currency, tax_rate_bps, subtotal_cents, tax_cents, total_cents, terms, payment_instructions, notes, created_at, updated_at) values (1, 'draft', '2026-12-21', 'Due on receipt', 'USD', 0, 100, 0, 100, '', '', '', 0, 0)"
			)
			.run();
		assert.equal(existsSync(`${database.databasePath}-wal`), true);

		const first = runBackup({ DATABASE_PATH: database.databasePath });
		assert.equal(first.status, 0, first.stderr || first.stdout);
		const firstBackup = backupPathFrom(first.stdout);
		assert.ok(firstBackup.startsWith(database.backupDir));
		assert.equal(
			readdirSync(database.backupDir).filter(
				(name) => name.endsWith('-wal') || name.endsWith('-shm')
			).length,
			0
		);

		const copy = new Database(firstBackup, { readonly: true });
		try {
			assert.equal(copy.pragma('integrity_check', { simple: true }), 'ok');
			assert.equal(
				(copy.prepare('select name from clients where id = 1').get() as { name: string }).name,
				'WAL Client'
			);
			assert.equal(
				(copy.prepare('select count(*) as n from invoices').get() as { n: number }).n,
				2
			);
		} finally {
			copy.close();
		}

		const customDir = join(rootDir, 'custom-backups');
		const second = runBackup({
			DATABASE_PATH: database.databasePath,
			BACKUP_DIR: customDir
		});
		assert.equal(second.status, 0, second.stderr || second.stdout);
		const secondBackup = backupPathFrom(second.stdout);
		assert.ok(secondBackup.startsWith(customDir));
		assert.notEqual(secondBackup, firstBackup);
	} finally {
		writer.close();
	}

	const missing = runBackup({
		DATABASE_PATH: join(rootDir, 'missing.sqlite'),
		BACKUP_DIR: join(rootDir, 'missing-backups')
	});
	assert.notEqual(missing.status, 0);
	assert.match(missing.stderr + missing.stdout, /Database file not found/);
});

test('restore replaces the database, clears sidecars, and creates a safety backup', () => {
	const { database } = makeDatabase();
	const writer = new Database(database.databasePath);
	let firstBackup: string;
	try {
		writer.prepare("update clients set name = 'WAL Client' where id = 1").run();
		const backup = runBackup({ DATABASE_PATH: database.databasePath });
		assert.equal(backup.status, 0, backup.stderr || backup.stdout);
		firstBackup = backupPathFrom(backup.stdout);
		writer.prepare("update clients set name = 'Changed Later' where id = 1").run();
	} finally {
		writer.close();
	}

	const restored = runRestore(database.databasePath, [firstBackup, '--yes']);
	assert.equal(restored.status, 0, restored.stderr || restored.stdout);
	assert.match(restored.stdout, /Backup verified:/);
	assert.match(restored.stdout, /Safety backup created:/);
	assert.match(restored.stdout, /Restored database:/);
	assert.equal(existsSync(`${database.databasePath}-wal`), false);
	assert.equal(existsSync(`${database.databasePath}-shm`), false);
	assert.equal(clientName(database.databasePath), 'WAL Client');
	assert.equal(
		readdirSync(database.backupDir).filter((name) => name.endsWith('-wal') || name.endsWith('-shm'))
			.length,
		0
	);

	const safetyName = readdirSync(database.backupDir).find((name) =>
		name.startsWith('pre-restore-')
	);
	assert.ok(safetyName);
	const safety = new Database(join(database.backupDir, safetyName), { readonly: true });
	try {
		assert.equal(
			(safety.prepare('select name from clients where id = 1').get() as { name: string }).name,
			'Changed Later'
		);
	} finally {
		safety.close();
	}
});

test('restore supports confirmation prompt, rejects invalid backups, and leaves data intact', () => {
	const { rootDir, database } = makeDatabase();
	const writer = new Database(database.databasePath);
	let backupPath: string;
	try {
		writer.prepare("update clients set name = 'Backup Name' where id = 1").run();
		const backup = runBackup({ DATABASE_PATH: database.databasePath });
		assert.equal(backup.status, 0, backup.stderr || backup.stdout);
		backupPath = backupPathFrom(backup.stdout);
		writer.prepare("update clients set name = 'Current Name' where id = 1").run();
	} finally {
		writer.close();
	}

	const cancelled = runRestore(database.databasePath, [backupPath], { input: 'no\n' });
	assert.equal(cancelled.status, 0, cancelled.stderr || cancelled.stdout);
	assert.match(cancelled.stdout, /Restore cancelled\./);
	assert.equal(clientName(database.databasePath), 'Current Name');

	const confirmed = runRestore(database.databasePath, [backupPath], { input: 'yes\n' });
	assert.equal(confirmed.status, 0, confirmed.stderr || confirmed.stdout);
	assert.match(confirmed.stdout, /Restored database:/);
	assert.equal(clientName(database.databasePath), 'Backup Name');

	const missing = runRestore(database.databasePath, [join(rootDir, 'missing.sqlite'), '--yes']);
	assert.notEqual(missing.status, 0);
	assert.match(missing.stderr + missing.stdout, /Backup file not found/);

	const notDatabase = join(rootDir, 'not-a-db.sqlite');
	writeFileSync(notDatabase, 'this is not a sqlite database');
	const invalid = runRestore(database.databasePath, [notDatabase, '--yes']);
	assert.notEqual(invalid.status, 0);
	assert.match(invalid.stderr + invalid.stdout, /not a database/i);

	const partialPath = join(rootDir, 'partial.sqlite');
	const partial = new Database(partialPath);
	partial.exec('create table clients (id integer primary key);');
	partial.close();
	const incomplete = runRestore(database.databasePath, [partialPath, '--yes']);
	assert.notEqual(incomplete.status, 0);
	assert.match(incomplete.stderr + incomplete.stdout, /missing required table/i);

	const sameFile = runRestore(database.databasePath, [database.databasePath, '--yes']);
	assert.notEqual(sameFile.status, 0);
	assert.match(sameFile.stderr + sameFile.stdout, /same database file/i);

	const noArgs = runRestore(database.databasePath, []);
	assert.notEqual(noArgs.status, 0);
	assert.match(noArgs.stderr + noArgs.stdout, /Usage:/);

	assert.equal(clientName(database.databasePath), 'Backup Name');
});
