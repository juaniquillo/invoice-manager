import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import * as schema from './schema';

export function resolveDatabasePath(): string {
	const configuredPath = process.env.DATABASE_PATH?.trim();
	return resolve(configuredPath || 'data/invoices.sqlite');
}

/**
 * Abre (o crea) la base SQLite y devuelve el cliente de Drizzle.
 * Quien llame a esta función es responsable de cerrar `sqlite` al terminar.
 */
export function createDatabase(databasePath = resolveDatabasePath()) {
	if (databasePath !== ':memory:') {
		mkdirSync(dirname(databasePath), { recursive: true });
	}

	const sqlite = new Database(databasePath);
	sqlite.pragma('journal_mode = WAL');
	sqlite.pragma('foreign_keys = ON');
	sqlite.pragma('busy_timeout = 5000');

	const db = drizzle(sqlite, { schema });

	return { db, sqlite, databasePath };
}

export type DatabaseConnection = ReturnType<typeof createDatabase>;
