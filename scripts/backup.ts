import { resolveDatabasePath } from '../src/lib/server/db/client';
import { createSqliteBackup, formatBytes, resolveBackupDir } from './backup-utils';

const databasePath = resolveDatabasePath();
const backupDir = resolveBackupDir(databasePath);

try {
	const result = await createSqliteBackup(databasePath, backupDir);
	console.log(`Backup created: ${result.path} (${formatBytes(result.bytes)})`);
} catch (error) {
	console.error(error instanceof Error ? error.message : String(error));
	process.exitCode = 1;
}
