import assert from 'node:assert/strict';
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { createDatabase } from '../../src/lib/server/db/client';

export const REPO_ROOT = resolve(fileURLToPath(new URL('../..', import.meta.url)));
export const TEST_EMAIL = 'admin@example.test';
export const TEST_PASSWORD = 'Prueba-segura-2026!';

const TSX_CLI = resolve(REPO_ROOT, 'node_modules/tsx/dist/cli.mjs');
const ISOLATED_ENV_KEYS = [
	'DATABASE_PATH',
	'BACKUP_DIR',
	'BACKUP_DRIVERS',
	'BACKUP_KEEP',
	'S3_ENDPOINT',
	'S3_REGION',
	'S3_BUCKET',
	'S3_ACCESS_KEY_ID',
	'S3_SECRET_ACCESS_KEY',
	'S3_SESSION_TOKEN',
	'S3_PREFIX',
	'S3_FORCE_PATH_STYLE',
	'ADMIN_EMAIL',
	'ADMIN_PASSWORD',
	'HOST',
	'PORT',
	'ORIGIN'
];

export function testEnv(extra: Record<string, string | undefined> = {}): NodeJS.ProcessEnv {
	const env: NodeJS.ProcessEnv = { ...process.env, SKIP_PROJECT_ENV_FILE: '1' };
	for (const key of ISOLATED_ENV_KEYS) delete env[key];
	for (const [key, value] of Object.entries(extra)) {
		if (value === undefined) delete env[key];
		else env[key] = value;
	}
	return env;
}

export function createTempDir(prefix = 'invoice-manager-test'): string {
	return mkdtempSync(join(tmpdir(), `${prefix}-`));
}

export function runTsxScript(
	script: string,
	env: Record<string, string | undefined> = {},
	options: { input?: string; args?: string[] } = {}
) {
	const result = spawnSync(process.execPath, [TSX_CLI, script, ...(options.args ?? [])], {
		cwd: REPO_ROOT,
		env: testEnv(env),
		encoding: 'utf8',
		input: options.input
	});
	if (result.error) throw result.error;
	return {
		status: result.status ?? 1,
		stdout: result.stdout ?? '',
		stderr: result.stderr ?? ''
	};
}

export function runTsxScriptAsync(
	script: string,
	env: Record<string, string | undefined> = {},
	options: { input?: string; args?: string[] } = {}
): Promise<{ status: number; stdout: string; stderr: string }> {
	return new Promise((resolvePromise, rejectPromise) => {
		const child = spawn(process.execPath, [TSX_CLI, script, ...(options.args ?? [])], {
			cwd: REPO_ROOT,
			env: testEnv(env),
			stdio: ['pipe', 'pipe', 'pipe']
		});
		let stdout = '';
		let stderr = '';
		child.stdout?.on('data', (chunk: Buffer | string) => {
			stdout += chunk.toString();
		});
		child.stderr?.on('data', (chunk: Buffer | string) => {
			stderr += chunk.toString();
		});
		child.on('error', rejectPromise);
		child.on('close', (code) => {
			resolvePromise({ status: code ?? 1, stdout, stderr });
		});
		child.stdin?.end(options.input ?? '');
	});
}

export interface TestDatabase {
	databasePath: string;
	dataDir: string;
	backupDir: string;
}

export function setupTestDatabase(
	rootDir: string,
	{ admin = true }: { admin?: boolean } = {}
): TestDatabase {
	const dataDir = join(rootDir, 'data');
	mkdirSync(dataDir, { recursive: true });
	const databasePath = join(dataDir, 'invoices.sqlite');

	const { db, sqlite } = createDatabase(databasePath);
	try {
		migrate(db, { migrationsFolder: join(REPO_ROOT, 'drizzle') });
	} finally {
		sqlite.close();
	}

	const seed = runTsxScript('scripts/seed.ts', { DATABASE_PATH: databasePath });
	if (seed.status !== 0) {
		throw new Error(`Could not seed test database:\n${seed.stdout}\n${seed.stderr}`);
	}

	if (admin) {
		const created = runTsxScript('scripts/create-admin.ts', {
			DATABASE_PATH: databasePath,
			ADMIN_EMAIL: TEST_EMAIL,
			ADMIN_PASSWORD: TEST_PASSWORD
		});
		if (created.status !== 0) {
			throw new Error(`Could not create test admin:\n${created.stdout}\n${created.stderr}`);
		}
	}

	return { databasePath, dataDir, backupDir: join(dataDir, 'backups') };
}

export async function getFreePort(): Promise<number> {
	const server = createServer();
	await new Promise<void>((resolvePromise, reject) => {
		server.once('error', reject);
		server.listen(0, '127.0.0.1', () => resolvePromise());
	});
	const address = server.address();
	const port = typeof address === 'object' && address ? address.port : 0;
	await new Promise<void>((resolvePromise, reject) => {
		server.close((error) => (error ? reject(error) : resolvePromise()));
	});
	if (!port) throw new Error('Could not allocate a free port.');
	return port;
}

export interface LauncherProcess {
	child: ChildProcess;
	getOutput: () => string;
	getError: () => string;
}

export function spawnLauncher(
	args: string[],
	env: Record<string, string | undefined>
): LauncherProcess {
	const child = spawn(process.execPath, ['scripts/start-server.mjs', ...args], {
		cwd: REPO_ROOT,
		env: testEnv(env),
		stdio: ['ignore', 'pipe', 'pipe']
	});
	let output = '';
	let errorOutput = '';
	child.stdout?.on('data', (chunk: Buffer | string) => {
		output += chunk.toString();
	});
	child.stderr?.on('data', (chunk: Buffer | string) => {
		errorOutput += chunk.toString();
	});
	return { child, getOutput: () => output, getError: () => errorOutput };
}

export async function stopProcess(child: ChildProcess): Promise<void> {
	if (child.exitCode !== null) return;
	child.kill();
	await Promise.race([
		once(child, 'exit'),
		new Promise((resolvePromise) => setTimeout(resolvePromise, 2500))
	]);
	if (child.exitCode === null) child.kill('SIGKILL');
}

export async function waitForHttp(
	baseUrl: string,
	launcher: LauncherProcess,
	timeoutMs = 10000
): Promise<void> {
	const start = Date.now();
	while (Date.now() - start < timeoutMs) {
		if (launcher.child.exitCode !== null) {
			throw new Error(`Server exited early:\n${launcher.getOutput()}\n${launcher.getError()}`);
		}
		try {
			const response = await fetch(`${baseUrl}/login`, { redirect: 'manual' });
			if (response.status < 500) return;
		} catch {
			// not listening yet
		}
		await new Promise((resolvePromise) => setTimeout(resolvePromise, 150));
	}
	throw new Error(
		`Timed out waiting for ${baseUrl}:\n${launcher.getOutput()}\n${launcher.getError()}`
	);
}

export interface TestAppContext extends TestDatabase {
	rootDir: string;
	port: number;
	baseUrl: string;
	launcher: LauncherProcess;
}

export async function withTestApp<T>(
	run: (context: TestAppContext) => Promise<T>,
	options: { admin?: boolean } = {}
): Promise<T> {
	const rootDir = createTempDir();
	let launcher: LauncherProcess | undefined;
	try {
		const database = setupTestDatabase(rootDir, options);
		const port = await getFreePort();
		const baseUrl = `http://127.0.0.1:${port}`;
		launcher = spawnLauncher(['--port', String(port), '--host', '127.0.0.1', '--origin', baseUrl], {
			DATABASE_PATH: database.databasePath
		});
		await waitForHttp(baseUrl, launcher);
		return await run({ ...database, rootDir, port, baseUrl, launcher });
	} finally {
		if (launcher) await stopProcess(launcher.child);
		rmSync(rootDir, { recursive: true, force: true });
	}
}

export interface HttpResponse {
	status: number;
	location: string | null;
	setCookies: string[];
	text: string;
}

export interface RequestOptions {
	method?: string;
	cookie?: string;
	form?: URLSearchParams | Record<string, string> | Array<[string, string]>;
	origin?: string;
	extraHeaders?: Record<string, string>;
}

export async function httpRequest(
	baseUrl: string,
	path: string,
	{ method = 'GET', cookie, form, origin, extraHeaders }: RequestOptions = {}
): Promise<HttpResponse> {
	const headers = new Headers({
		accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
	});
	if (cookie) headers.set('cookie', cookie);
	if (extraHeaders) {
		for (const [name, value] of Object.entries(extraHeaders)) headers.set(name, value);
	}
	let body: string | undefined;
	if (form) {
		headers.set('content-type', 'application/x-www-form-urlencoded');
		headers.set('origin', origin ?? baseUrl);
		if (form instanceof URLSearchParams) body = form.toString();
		else if (Array.isArray(form)) {
			const params = new URLSearchParams();
			for (const [key, value] of form) params.append(key, value);
			body = params.toString();
		} else {
			body = new URLSearchParams(form).toString();
		}
	}
	const response = await fetch(`${baseUrl}${path}`, {
		method,
		headers,
		body,
		redirect: 'manual'
	});
	const setCookies =
		typeof response.headers.getSetCookie === 'function' ? response.headers.getSetCookie() : [];
	const text = await response.text();
	return { status: response.status, location: response.headers.get('location'), setCookies, text };
}

export function formEntries(items: Array<[string, string]>): URLSearchParams {
	const params = new URLSearchParams();
	for (const [key, value] of items) params.append(key, value);
	return params;
}

export function extractCookie(setCookies: string[], name = 'admin_session'): string | null {
	for (const header of setCookies) {
		const [pair] = header.split(';');
		if (pair.startsWith(`${name}=`)) return pair;
	}
	return null;
}

export async function login(
	baseUrl: string,
	origin = baseUrl,
	email = TEST_EMAIL,
	password = TEST_PASSWORD
): Promise<{ cookie: string; cookieHeader: string; response: HttpResponse }> {
	const response = await httpRequest(baseUrl, '/login', {
		method: 'POST',
		form: { email, password },
		origin
	});
	assert.equal(response.status, 303, `Login failed with status ${response.status}`);
	const cookieHeader = response.setCookies.find((header) => header.startsWith('admin_session='));
	assert.ok(cookieHeader, 'Login did not return an admin_session cookie.');
	const cookie = extractCookie(response.setCookies);
	assert.ok(cookie);
	return { cookie, cookieHeader, response };
}

export function hasCurrentNav(html: string, pageUrl: string, expectedPath: string): boolean {
	const tags = [...html.matchAll(/<a\b[^>]*class="nav-link[^"]*"[^>]*>/g)].map((match) => match[0]);
	return tags.some((tag) => {
		const href = tag.match(/href="([^"]*)"/)?.[1];
		const current = tag.match(/aria-current="([^"]*)"/)?.[1];
		return (
			Boolean(href) && current === 'page' && new URL(href ?? '', pageUrl).pathname === expectedPath
		);
	});
}

export function adminSettingsEntries(
	defaultTemplate: string,
	overrides: Record<string, string> = {}
): Array<[string, string]> {
	return Object.entries({
		issuerName: 'Juaniquillo Studio',
		issuerAddress: '123 Calle Sol\nSan Juan, PR 00901',
		issuerContact: 'hello@juaniquillo.test · (787) 555-0100',
		issuerTaxId: 'EIN / Tax ID: 12-3456789',
		issuerFooterName: 'Juaniquillo Studio',
		invoicePrefix: 'JQ',
		defaultTemplate,
		defaultInvoiceLanguage: 'en',
		...overrides
	});
}
