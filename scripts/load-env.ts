import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Loads the project-root `.env` file for command-line scripts when present.
 * Variables already set in the real environment take precedence.
 */
export function loadProjectEnv(): void {
	if (process.env.SKIP_PROJECT_ENV_FILE === '1') return;
	const envPath = resolve(import.meta.dirname, '..', '.env');
	if (existsSync(envPath)) process.loadEnvFile(envPath);
}
