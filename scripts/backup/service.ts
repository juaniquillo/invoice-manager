import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
	backupNameSortKey,
	backupTimestamp,
	createSqliteSnapshot,
	sha256File
} from '../backup-utils';
import type { BackupConfig, BackupDriverId } from './config';
import { createDriver, type BackupDriver, type BackupObject } from './drivers';

export interface BackupStoreResult {
	driver: BackupDriverId;
	location: string;
	pruned: string[];
}

export interface BackupWarning {
	driver: BackupDriverId;
	message: string;
}

export interface BackupError {
	driver: BackupDriverId;
	message: string;
}

export interface BackupRunResult {
	name: string;
	bytes: number;
	sha256: string;
	stored: BackupStoreResult[];
	warnings: BackupWarning[];
	errors: BackupError[];
}

function errorMessage(error: unknown): string {
	return error instanceof Error ? error.message : String(error);
}

export function compareBackupsNewestFirst(a: BackupObject, b: BackupObject): number {
	const aTime = a.lastModified?.getTime() ?? 0;
	const bTime = b.lastModified?.getTime() ?? 0;
	if (aTime !== bTime) return bTime - aTime;
	const nameDiff = backupNameSortKey(b.name) - backupNameSortKey(a.name);
	if (nameDiff !== 0) return nameDiff;
	return b.name.localeCompare(a.name);
}

export function selectBackupsToPrune(
	items: BackupObject[],
	keep: number,
	protectedName?: string
): BackupObject[] {
	if (keep <= 0) return [];
	const sorted = [...items].sort(compareBackupsNewestFirst);
	return sorted
		.slice(keep)
		.filter((item) => item.name !== protectedName)
		.reverse();
}

function backupNameFor(stamp: string, counter: number): string {
	return counter === 1 ? `invoices-${stamp}.sqlite` : `invoices-${stamp}-${counter}.sqlite`;
}

async function nextAvailableBackupName(drivers: BackupDriver[], now: Date): Promise<string> {
	const stamp = backupTimestamp(now);
	for (let counter = 1; counter <= 999; counter += 1) {
		const name = backupNameFor(stamp, counter);
		const exists = await Promise.all(drivers.map((driver) => driver.exists(name)));
		if (!exists.some(Boolean)) return name;
	}
	throw new Error('Could not allocate a unique backup name.');
}

export async function pruneDriver(
	driver: BackupDriver,
	keep: number,
	protectedName: string
): Promise<string[]> {
	if (keep <= 0) return [];
	const items = await driver.list();
	const expired = selectBackupsToPrune(items, keep, protectedName);
	const deleted: string[] = [];
	for (const item of expired) {
		await driver.remove(item.name);
		deleted.push(item.name);
	}
	return deleted;
}

export async function runBackup({
	databasePath,
	config,
	now = new Date()
}: {
	databasePath: string;
	config: BackupConfig;
	now?: Date;
}): Promise<BackupRunResult> {
	if (!existsSync(databasePath)) {
		throw new Error(`Database file not found: ${databasePath}`);
	}

	const drivers = config.drivers.map(createDriver);
	const stagingDir = mkdtempSync(join(tmpdir(), 'invoice-manager-backup-'));

	try {
		const name = await nextAvailableBackupName(drivers, now);
		const snapshotPath = join(stagingDir, name);
		const bytes = await createSqliteSnapshot(databasePath, snapshotPath);
		const sha256 = await sha256File(snapshotPath);

		const result: BackupRunResult = {
			name,
			bytes,
			sha256,
			stored: [],
			warnings: [],
			errors: []
		};

		for (const driver of drivers) {
			let location: string;
			try {
				location = await driver.store(snapshotPath, name, sha256, bytes);
			} catch (error) {
				result.errors.push({ driver: driver.id, message: errorMessage(error) });
				continue;
			}

			let pruned: string[] = [];
			try {
				pruned = await pruneDriver(driver, config.keep, name);
			} catch (error) {
				result.warnings.push({
					driver: driver.id,
					message: `Could not prune old backups: ${errorMessage(error)}`
				});
			}
			result.stored.push({ driver: driver.id, location, pruned });
		}

		return result;
	} finally {
		rmSync(stagingDir, { recursive: true, force: true });
	}
}
