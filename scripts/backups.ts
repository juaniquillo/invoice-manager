import { resolveDatabasePath } from '../src/lib/server/db/client';
import { loadBackupConfig } from './backup/config';
import { createDriver } from './backup/drivers';
import { compareBackupsNewestFirst } from './backup/service';
import { formatBytes } from './backup-utils';
import { loadProjectEnv } from './load-env';

loadProjectEnv();

try {
	const databasePath = resolveDatabasePath();
	const config = loadBackupConfig(databasePath);

	for (const driverConfig of config.drivers) {
		const driver = createDriver(driverConfig);
		const items = (await driver.list()).sort(compareBackupsNewestFirst);
		console.log(`${driver.id}:`);
		if (items.length === 0) {
			console.log('  (no backups)');
			continue;
		}
		for (const item of items) {
			const modified = item.lastModified ? item.lastModified.toISOString() : 'unknown time';
			console.log(`  ${item.ref}  ${formatBytes(item.bytes)}  ${modified}  ${item.location}`);
		}
	}
} catch (error) {
	console.error(error instanceof Error ? error.message : String(error));
	process.exitCode = 1;
}
