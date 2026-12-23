import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, test } from 'node:test';
import {
	backupNameSortKey,
	checksumFileContent,
	checksumSidecarPath,
	isBackupName,
	parseChecksumFile,
	sha256Buffer,
	sha256File,
	verifyLocalChecksum
} from '../../scripts/backup-utils';
import {
	loadBackupConfig,
	loadS3DriverConfig,
	normalizeS3Prefix,
	parseBackupDrivers,
	parseBackupKeep
} from '../../scripts/backup/config';
import { selectBackupsToPrune } from '../../scripts/backup/service';
import type { BackupObject } from '../../scripts/backup/drivers';

const tempDirectories: string[] = [];

function makeTempDir(): string {
	const dir = mkdtempSync(join(tmpdir(), 'invoice-backup-system-'));
	tempDirectories.push(dir);
	return dir;
}

function backupObject(name: string, modified: Date): BackupObject {
	return {
		name,
		bytes: 100,
		lastModified: modified,
		ref: `local:${name}`,
		location: name
	};
}

afterEach(() => {
	while (tempDirectories.length > 0) {
		const dir = tempDirectories.pop();
		if (dir) rmSync(dir, { recursive: true, force: true });
	}
});

test('load backup defaults for local storage, prefix, and retention', () => {
	const databasePath = join(resolve('project-root'), 'data', 'invoices.sqlite');
	const config = loadBackupConfig(databasePath, {});
	assert.equal(config.keep, 30);
	assert.deepEqual(config.drivers, [
		{ id: 'local', dir: join(resolve('project-root'), 'data', 'backups') }
	]);

	const custom = loadBackupConfig(databasePath, {
		BACKUP_DIR: join(resolve('project-root'), 'copies'),
		BACKUP_KEEP: '0'
	});
	assert.equal(custom.keep, 0);
	assert.deepEqual(custom.drivers, [{ id: 'local', dir: join(resolve('project-root'), 'copies') }]);
});

test('parse driver lists and retention counts with clear errors', () => {
	assert.deepEqual(parseBackupDrivers(undefined), ['local']);
	assert.deepEqual(parseBackupDrivers(''), ['local']);
	assert.deepEqual(parseBackupDrivers(' Local, s3,local '), ['local', 's3']);
	assert.throws(() => parseBackupDrivers('local,'), /empty entry/);
	assert.throws(() => parseBackupDrivers('ftp'), /Unknown backup driver/);

	assert.equal(parseBackupKeep(undefined), 30);
	assert.equal(parseBackupKeep('1'), 1);
	assert.equal(parseBackupKeep('0'), 0);
	assert.throws(() => parseBackupKeep('-1'), /non-negative integer/);
	assert.throws(() => parseBackupKeep('many'), /non-negative integer/);
});

test('normalize S3 configuration and validate required credentials', () => {
	const r2 = loadS3DriverConfig({
		S3_ENDPOINT: 'https://account.r2.cloudflarestorage.com/',
		S3_BUCKET: 'backups',
		S3_ACCESS_KEY_ID: 'access',
		S3_SECRET_ACCESS_KEY: 'secret'
	});
	assert.equal(r2.endpoint, 'https://account.r2.cloudflarestorage.com');
	assert.equal(r2.region, 'auto');
	assert.equal(r2.prefix, 'invoice-manager/');
	assert.equal(r2.forcePathStyle, true);

	const aws = loadS3DriverConfig({
		S3_REGION: 'us-east-1',
		S3_BUCKET: 'bucket',
		S3_ACCESS_KEY_ID: 'access',
		S3_SECRET_ACCESS_KEY: 'secret',
		S3_PREFIX: '/custom//',
		S3_FORCE_PATH_STYLE: 'false'
	});
	assert.equal(aws.endpoint, undefined);
	assert.equal(aws.region, 'us-east-1');
	assert.equal(aws.prefix, 'custom//');
	assert.equal(aws.forcePathStyle, false);

	assert.equal(normalizeS3Prefix(''), '');
	assert.equal(normalizeS3Prefix('/backups'), 'backups/');

	assert.throws(
		() =>
			loadS3DriverConfig({
				S3_ENDPOINT: 'https://account.r2.cloudflarestorage.com',
				S3_BUCKET: 'backups'
			}),
		/S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY/
	);
	assert.throws(
		() =>
			loadS3DriverConfig({
				S3_BUCKET: 'bucket',
				S3_ACCESS_KEY_ID: 'access',
				S3_SECRET_ACCESS_KEY: 'secret'
			}),
		/S3_REGION/
	);
	assert.throws(
		() =>
			loadS3DriverConfig({
				S3_ENDPOINT: 'ftp://example.test',
				S3_BUCKET: 'backups',
				S3_ACCESS_KEY_ID: 'access',
				S3_SECRET_ACCESS_KEY: 'secret'
			}),
		/http\(s\) URL/
	);
	assert.throws(
		() =>
			loadS3DriverConfig({
				S3_ENDPOINT: 'https://account.r2.cloudflarestorage.com',
				S3_BUCKET: 'backups',
				S3_ACCESS_KEY_ID: 'access',
				S3_SECRET_ACCESS_KEY: 'secret',
				S3_FORCE_PATH_STYLE: 'maybe'
			}),
		/true or false/
	);

	const both = loadBackupConfig('C:\\data\\invoices.sqlite', {
		BACKUP_DRIVERS: 'local,s3',
		BACKUP_KEEP: '5',
		S3_ENDPOINT: 'https://account.r2.cloudflarestorage.com',
		S3_BUCKET: 'backups',
		S3_ACCESS_KEY_ID: 'access',
		S3_SECRET_ACCESS_KEY: 'secret'
	});
	assert.equal(both.keep, 5);
	assert.deepEqual(
		both.drivers.map((driver) => driver.id),
		['local', 's3']
	);
});

test('write, parse, and verify SHA-256 sidecar files', async () => {
	const dir = makeTempDir();
	const file = join(dir, 'invoices-20261221-153045.sqlite');
	const content = 'sqlite backup bytes';
	writeFileSync(file, content);
	const expected = sha256Buffer(content);
	assert.equal(await sha256File(file), expected);

	assert.deepEqual(parseChecksumFile(`${expected}  invoices-20261221-153045.sqlite\n`), {
		sha256: expected,
		filename: 'invoices-20261221-153045.sqlite'
	});
	assert.deepEqual(parseChecksumFile(`${expected.toUpperCase()} *backup.sqlite\r\n`), {
		sha256: expected,
		filename: 'backup.sqlite'
	});
	assert.throws(() => parseChecksumFile(''), /empty/i);
	assert.throws(() => parseChecksumFile('not a checksum'), /sha256sum format/);

	assert.equal(await verifyLocalChecksum(file).then((result) => result.verified), false);

	writeFileSync(
		checksumSidecarPath(file),
		checksumFileContent('invoices-20261221-153045.sqlite', expected)
	);
	const verified = await verifyLocalChecksum(file);
	assert.deepEqual(verified, { verified: true, sha256: expected });

	writeFileSync(
		checksumSidecarPath(file),
		checksumFileContent('invoices-20261221-153045.sqlite', '0'.repeat(64))
	);
	await assert.rejects(() => verifyLocalChecksum(file), /Checksum mismatch/);

	writeFileSync(checksumSidecarPath(file), checksumFileContent('other.sqlite', expected));
	await assert.rejects(() => verifyLocalChecksum(file), /refers to other\.sqlite/);
});

test('recognize backup names and order collisions chronologically', () => {
	assert.equal(isBackupName('invoices-20261221-153045.sqlite'), true);
	assert.equal(isBackupName('invoices-20261221-153045-2.sqlite'), true);
	assert.equal(isBackupName('pre-restore-20261221-153045.sqlite'), false);
	assert.equal(isBackupName('invoices-20261221-153045.sqlite.sha256'), false);
	assert.equal(isBackupName('../invoices-20261221-153045.sqlite'), false);

	const base = 'invoices-20261221-153045.sqlite';
	const second = 'invoices-20261221-153045-2.sqlite';
	assert.ok(backupNameSortKey(second) > backupNameSortKey(base));
	assert.ok(backupNameSortKey('invoices-20261221-153046.sqlite') > backupNameSortKey(second));
});

test('select oldest backups for retention while protecting safety and current backups', () => {
	const older = backupObject('invoices-20261219-100000.sqlite', new Date('2026-12-19T10:00:00Z'));
	const middle = backupObject('invoices-20261220-100000.sqlite', new Date('2026-12-20T10:00:00Z'));
	const newest = backupObject('invoices-20261221-100000.sqlite', new Date('2026-12-21T10:00:00Z'));

	assert.deepEqual(
		selectBackupsToPrune([older, newest, middle], 2).map((item) => item.name),
		[older.name]
	);
	assert.deepEqual(
		selectBackupsToPrune([older, newest, middle], 1).map((item) => item.name),
		[older.name, middle.name]
	);
	assert.deepEqual(selectBackupsToPrune([older, newest, middle], 0), []);
	assert.deepEqual(
		selectBackupsToPrune([older, newest, middle], 1, middle.name).map((item) => item.name),
		[older.name]
	);

	// Same-second backups use the numeric collision suffix when timestamps tie.
	const tieBase = backupObject('invoices-20261221-100000.sqlite', new Date('2026-12-21T10:00:00Z'));
	const tieSecond = backupObject(
		'invoices-20261221-100000-2.sqlite',
		new Date('2026-12-21T10:00:00Z')
	);
	assert.deepEqual(
		selectBackupsToPrune([tieBase, tieSecond], 1).map((item) => item.name),
		[tieBase.name]
	);
});
