import { resolveBackupDir } from '../backup-utils';

export type BackupDriverId = 'local' | 's3';

export const DEFAULT_BACKUP_KEEP = 30;
export const DEFAULT_S3_PREFIX = 'invoice-manager/';

export interface LocalBackupDriverConfig {
	id: 'local';
	dir: string;
}

export interface S3BackupDriverConfig {
	id: 's3';
	endpoint: string | undefined;
	region: string;
	bucket: string;
	accessKeyId: string;
	secretAccessKey: string;
	sessionToken: string | undefined;
	prefix: string;
	forcePathStyle: boolean;
}

export type BackupDriverConfig = LocalBackupDriverConfig | S3BackupDriverConfig;

export interface BackupConfig {
	keep: number;
	drivers: BackupDriverConfig[];
}

export function parseBackupDrivers(value: string | undefined): BackupDriverId[] {
	if (value === undefined || value.trim() === '') return ['local'];

	const drivers: BackupDriverId[] = [];
	for (const raw of value.split(',')) {
		const id = raw.trim().toLowerCase();
		if (!id) throw new Error('BACKUP_DRIVERS contains an empty entry.');
		if (id !== 'local' && id !== 's3') {
			throw new Error(`Unknown backup driver "${id}". Use "local" and/or "s3".`);
		}
		if (!drivers.includes(id)) drivers.push(id);
	}
	if (drivers.length === 0) throw new Error('BACKUP_DRIVERS must list at least one driver.');
	return drivers;
}

export function parseBackupKeep(value: string | undefined): number {
	if (value === undefined || value.trim() === '') return DEFAULT_BACKUP_KEEP;
	const trimmed = value.trim();
	if (!/^\d+$/.test(trimmed)) {
		throw new Error('BACKUP_KEEP must be a non-negative integer (0 keeps all backups).');
	}
	const keep = Number(trimmed);
	if (!Number.isSafeInteger(keep)) {
		throw new Error('BACKUP_KEEP is too large.');
	}
	return keep;
}

export function normalizeS3Prefix(value: string | undefined): string {
	if (value === undefined) return DEFAULT_S3_PREFIX;
	let prefix = value.trim().replace(/^\/+/, '');
	if (!prefix) return '';
	if (!prefix.endsWith('/')) prefix += '/';
	return prefix;
}

function parseBoolean(value: string | undefined, fallback: boolean, name: string): boolean {
	if (value === undefined || value.trim() === '') return fallback;
	const normalized = value.trim().toLowerCase();
	if (['1', 'true', 'yes', 'on'].includes(normalized)) return true;
	if (['0', 'false', 'no', 'off'].includes(normalized)) return false;
	throw new Error(`${name} must be true or false.`);
}

function requiredEnv(env: NodeJS.ProcessEnv, name: string): string {
	const value = env[name]?.trim();
	if (!value) throw new Error(`Missing required environment variable ${name}.`);
	return value;
}

function loadS3Endpoint(env: NodeJS.ProcessEnv): string | undefined {
	const raw = env.S3_ENDPOINT?.trim();
	if (!raw) return undefined;
	let url: URL;
	try {
		url = new URL(raw);
	} catch {
		throw new Error('S3_ENDPOINT must be an http(s) URL.');
	}
	if (url.protocol !== 'http:' && url.protocol !== 'https:') {
		throw new Error('S3_ENDPOINT must be an http(s) URL.');
	}
	if (url.search || url.hash) {
		throw new Error('S3_ENDPOINT must not include a query string or hash.');
	}
	return raw.replace(/\/+$/, '');
}

export function loadLocalDriverConfig(
	databasePath: string,
	env: NodeJS.ProcessEnv = process.env
): LocalBackupDriverConfig {
	return { id: 'local', dir: resolveBackupDir(databasePath, env) };
}

export function loadS3DriverConfig(env: NodeJS.ProcessEnv = process.env): S3BackupDriverConfig {
	const missing = ['S3_BUCKET', 'S3_ACCESS_KEY_ID', 'S3_SECRET_ACCESS_KEY'].filter(
		(name) => !env[name]?.trim()
	);
	const endpoint = loadS3Endpoint(env);
	const region = env.S3_REGION?.trim() || (endpoint ? 'auto' : '');
	if (!region) missing.push('S3_REGION');
	if (missing.length > 0) {
		throw new Error(
			`S3 backup driver is missing required environment variable(s): ${missing.join(', ')}.`
		);
	}

	return {
		id: 's3',
		endpoint,
		region,
		bucket: requiredEnv(env, 'S3_BUCKET'),
		accessKeyId: requiredEnv(env, 'S3_ACCESS_KEY_ID'),
		secretAccessKey: requiredEnv(env, 'S3_SECRET_ACCESS_KEY'),
		sessionToken: env.S3_SESSION_TOKEN?.trim() || undefined,
		prefix: normalizeS3Prefix(env.S3_PREFIX),
		forcePathStyle: parseBoolean(
			env.S3_FORCE_PATH_STYLE,
			endpoint !== undefined,
			'S3_FORCE_PATH_STYLE'
		)
	};
}

export function loadBackupConfig(
	databasePath: string,
	env: NodeJS.ProcessEnv = process.env
): BackupConfig {
	const keep = parseBackupKeep(env.BACKUP_KEEP);
	const drivers = parseBackupDrivers(env.BACKUP_DRIVERS).map((id) =>
		id === 'local' ? loadLocalDriverConfig(databasePath, env) : loadS3DriverConfig(env)
	);
	return { keep, drivers };
}
