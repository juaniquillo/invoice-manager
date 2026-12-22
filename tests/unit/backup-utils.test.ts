import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, test } from 'node:test';
import Database from 'better-sqlite3';
import {
	backupTimestamp,
	createSqliteBackup,
	formatBytes,
	resolveBackupDir
} from '../../scripts/backup-utils';

const tempDirectories: string[] = [];

function makeTempDir(): string {
	const dir = mkdtempSync(join(tmpdir(), 'invoice-backup-utils-'));
	tempDirectories.push(dir);
	return dir;
}

afterEach(() => {
	delete process.env.BACKUP_DIR;
	while (tempDirectories.length > 0) {
		const dir = tempDirectories.pop();
		if (dir) rmSync(dir, { recursive: true, force: true });
	}
});

test('format backup timestamps and file sizes', () => {
	assert.equal(backupTimestamp(new Date(2026, 11, 21, 15, 30, 45)), '20261221-153045');
	assert.equal(formatBytes(512), '512 B');
	assert.equal(formatBytes(2048), '2.0 KB');
	assert.equal(formatBytes(2 * 1024 * 1024), '2.00 MB');
});

test('resolve backup directory beside the database and honour BACKUP_DIR', () => {
	const root = makeTempDir();
	const databasePath = join(root, 'data', 'invoices.sqlite');
	assert.equal(resolveBackupDir(databasePath), join(root, 'data', 'backups'));

	process.env.BACKUP_DIR = join(root, 'custom-backups');
	assert.equal(resolveBackupDir(databasePath), join(root, 'custom-backups'));

	process.env.BACKUP_DIR = 'relative-backups';
	assert.equal(resolveBackupDir(databasePath), resolve('relative-backups'));
});

test('create a verified standalone backup and unique names', async () => {
	const dir = makeTempDir();
	const databasePath = join(dir, 'source.sqlite');
	const backupDir = join(dir, 'backups');

	// Keep a writer open so the committed row is only in WAL when the backup starts.
	const writer = new Database(databasePath);
	writer.exec(
		'pragma journal_mode = WAL; create table clients (id integer primary key, name text);'
	);
	writer.prepare('insert into clients (name) values (?)').run('WAL Client');

	try {
		const first = await createSqliteBackup(databasePath, backupDir);
		const second = await createSqliteBackup(databasePath, backupDir);

		assert.ok(existsSync(first.path));
		assert.ok(existsSync(second.path));
		assert.notEqual(first.path, second.path);
		assert.ok(first.bytes > 0);
		assert.deepEqual(
			readdirSync(backupDir).filter((name) => name.endsWith('-wal') || name.endsWith('-shm')),
			[]
		);

		const copy = new Database(first.path, { readonly: true });
		try {
			assert.equal(copy.pragma('integrity_check', { simple: true }), 'ok');
			assert.deepEqual(copy.prepare('select name from clients').all(), [{ name: 'WAL Client' }]);
		} finally {
			copy.close();
		}
	} finally {
		writer.close();
	}
});

test('reject a missing database without creating a backup', async () => {
	const dir = makeTempDir();
	const backupDir = join(dir, 'backups');
	mkdirSync(dir, { recursive: true });

	await assert.rejects(
		() => createSqliteBackup(join(dir, 'missing.sqlite'), backupDir),
		/Database file not found/
	);
	assert.equal(existsSync(backupDir), false);
});
