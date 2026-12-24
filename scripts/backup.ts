import { resolveDatabasePath } from '../src/lib/server/db/client';
import { loadBackupConfig } from './backup/config';
import { runBackup } from './backup/service';
import { formatBytes } from './backup-utils';
import { loadProjectEnv } from './load-env';

loadProjectEnv();

try {
	const databasePath = resolveDatabasePath();
	const config = loadBackupConfig(databasePath);
	const result = await runBackup({ databasePath, config });

	for (const stored of result.stored) {
		if (stored.driver === 'local') {
			console.log(`Backup created: ${stored.location} (${formatBytes(result.bytes)})`);
		} else {
			console.log(`Backup uploaded: ${stored.location} (${formatBytes(result.bytes)})`);
		}
	}
	if (result.stored.length > 0) {
		console.log(`SHA-256: ${result.sha256}`);
	}
	for (const stored of result.stored) {
		for (const name of stored.pruned) {
			console.log(`Pruned old ${stored.driver} backup: ${name}`);
		}
	}
	for (const warning of result.warnings) {
		console.warn(`Warning (${warning.driver}): ${warning.message}`);
	}
	for (const error of result.errors) {
		console.error(`Backup failed (${error.driver}): ${error.message}`);
	}
	if (result.errors.length > 0) process.exitCode = 1;
} catch (error) {
	console.error(error instanceof Error ? error.message : String(error));
	process.exitCode = 1;
}
