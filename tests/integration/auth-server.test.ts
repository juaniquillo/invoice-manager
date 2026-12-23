import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { resolve } from 'node:path';
import { test } from 'node:test';
import {
	REPO_ROOT,
	createTempDir,
	extractCookie,
	formEntries,
	getFreePort,
	httpRequest,
	login,
	setupTestDatabase,
	spawnLauncher,
	stopProcess,
	waitForHttp
} from './helpers';

function hasPrivateLanInterface(): boolean {
	for (const addresses of Object.values(networkInterfaces())) {
		for (const address of addresses ?? []) {
			if (address.family !== 'IPv4' || address.internal) continue;
			if (
				address.address.startsWith('192.168.') ||
				address.address.startsWith('10.') ||
				/^172\.(1[6-9]|2\d|3[01])\./.test(address.address)
			) {
				return true;
			}
		}
	}
	return false;
}

test('local production server: login, logout, and invalid-session cookie cleanup', async () => {
	const rootDir = createTempDir();
	const { databasePath } = setupTestDatabase(rootDir);
	const port = await getFreePort();
	const baseUrl = `http://127.0.0.1:${port}`;
	const launcher = spawnLauncher(
		['--port', String(port), '--host', '127.0.0.1', '--origin', baseUrl],
		{ DATABASE_PATH: databasePath }
	);
	try {
		await waitForHttp(baseUrl, launcher);
		assert.match(launcher.getOutput(), new RegExp(`Bind:\\s+127\\.0\\.0\\.1:${port}`));
		assert.match(launcher.getOutput(), new RegExp(`Origin:\\s+${baseUrl.replaceAll('.', '\\.')}`));

		let response = await httpRequest(baseUrl, '/');
		assert.equal(response.status, 200);
		assert.equal((response.text.match(/<h1\b/g) ?? []).length, 2);
		assert.match(response.text, /<h1[^>]*id="lightbox-title"/);
		assert.match(response.text, /Invoices,[\s\S]*?without the back office\./);
		assert.match(response.text, /Everything from first draft to final record\./);
		assert.match(response.text, /Draft, check, issue\. Nothing slips through\./);
		assert.match(response.text, /Your invoices belong on your machine\./);
		assert.match(response.text, /href="[^"]*admin"/);
		assert.match(response.text, /href="https:\/\/github\.com\/juaniquillo\/invoice-manager"/);
		assert.match(
			response.text,
			/aria-label="View Invoice Manager source on GitHub \(opens in a new tab\)"/
		);
		assert.match(response.text, /View source on GitHub/);
		assert.match(response.text, /target="_blank"/);
		assert.match(response.text, /rel="noopener noreferrer"/);
		assert.equal((response.text.match(/name="showcase-template"/g) ?? []).length, 5);
		assert.equal((response.text.match(/name="showcase-language"/g) ?? []).length, 2);
		assert.match(response.text, /Sample preview/);
		assert.match(response.text, /\/showcase\/classic-en\.webp/);
		assert.doesNotMatch(response.text, /\/showcase\/ledger-es\.webp/);
		assert.equal((response.text.match(/class="invoice-image/g) ?? []).length, 10);
		assert.match(response.text, /width="860"/);
		assert.match(response.text, /height="1113"/);
		assert.doesNotMatch(response.text, /data-template=/);
		assert.match(response.text, /class="invoice-open/);
		assert.match(response.text, /Open enlarged preview of the Classic template in English/);
		assert.match(response.text, /class="lightbox/);
		assert.match(response.text, /aria-labelledby="lightbox-title"/);
		assert.match(response.text, /aria-describedby="lightbox-hint"/);
		assert.doesNotMatch(response.text, /role="dialog"/);
		assert.doesNotMatch(response.text, /aria-modal/);
		for (const control of ['Zoom in', 'Zoom out', 'Reset zoom', 'Close enlarged preview']) {
			assert.match(response.text, new RegExp(`aria-label="${control}"`));
		}
		assert.match(response.text, /class="zoom-status[^"]*"[^>]*>100%<\/output>/);
		assert.match(response.text, /aria-live="polite"/);
		assert.match(response.text, /aria-keyshortcuts="\+ ="/);
		assert.match(response.text, /aria-keyshortcuts="0"/);
		assert.match(response.text, /Press 0 to reset\. Drag or use the arrow keys to pan/);
		assert.match(response.text, /aria-label="Zoom out"[^>]*aria-disabled="true"/);
		assert.match(response.text, /aria-label="Reset zoom"[^>]*aria-disabled="true"/);
		assert.match(response.text, /<meta name="color-scheme" content="light dark"/);
		assert.match(response.text, /class="theme-toggle/);
		assert.match(response.text, /Switch to dark theme/);
		assert.match(response.text, /Switch to light theme/);

		const imageResponse = await fetch(`${baseUrl}/showcase/classic-en.webp`);
		assert.equal(imageResponse.status, 200);
		assert.match(imageResponse.headers.get('content-type') ?? '', /image\/webp/);
		assert.ok((await imageResponse.arrayBuffer()).byteLength > 1000);

		const zoomImageResponse = await fetch(`${baseUrl}/showcase/zoom/classic-en.webp`);
		assert.equal(zoomImageResponse.status, 200);
		assert.match(zoomImageResponse.headers.get('content-type') ?? '', /image\/webp/);
		assert.ok((await zoomImageResponse.arrayBuffer()).byteLength > 1000);

		response = await httpRequest(baseUrl, '/showcase/classic/en');
		assert.equal(response.status, 404);

		response = await httpRequest(baseUrl, '/login');
		assert.equal(response.status, 200);
		assert.match(response.text, /class="theme-toggle/);

		response = await httpRequest(baseUrl, '/admin');
		assert.equal(response.status, 303);
		assert.match(response.location ?? '', /^\/login\?next=/);

		const session = await login(baseUrl);
		assert.match(session.cookieHeader, /HttpOnly/i);
		assert.match(session.cookieHeader, /SameSite=Lax/i);
		assert.doesNotMatch(session.cookieHeader, /(?:^|;\s*)Secure\b/i);

		response = await httpRequest(baseUrl, '/admin', { cookie: session.cookie });
		assert.equal(response.status, 200);
		assert.match(response.text, /Your workspace/);
		assert.match(response.text, /class="theme-toggle/);

		response = await httpRequest(baseUrl, '/admin?/logout', {
			method: 'POST',
			cookie: session.cookie,
			form: formEntries([])
		});
		assert.equal(response.status, 303);
		assert.equal(response.location, '/login');
		const clearedLogout = extractCookie(response.setCookies);
		assert.match(clearedLogout ?? '', /^admin_session=$/);
		const clearedHeader = response.setCookies.find((header) => header.startsWith('admin_session='));
		assert.doesNotMatch(clearedHeader ?? '', /(?:^|;\s*)Secure\b/i);

		response = await httpRequest(baseUrl, '/admin', { cookie: session.cookie });
		assert.equal(response.status, 303);
		assert.match(response.location ?? '', /^\/login\?next=/);

		response = await httpRequest(baseUrl, '/admin', {
			cookie: 'admin_session=not-a-real-session'
		});
		assert.equal(response.status, 303);
		assert.match(response.location ?? '', /^\/login\?next=/);
		assert.ok(
			response.setCookies.some((header) => header.startsWith('admin_session=')),
			'Invalid session cookie should be cleared.'
		);
	} finally {
		await stopProcess(launcher.child);
		rmSync(rootDir, { recursive: true, force: true });
	}
});

test('HTTPS origin keeps Secure session cookies', async () => {
	const rootDir = createTempDir();
	const { databasePath } = setupTestDatabase(rootDir);
	const port = await getFreePort();
	const localUrl = `http://127.0.0.1:${port}`;
	const httpsOrigin = 'https://invoices.example.test';
	const launcher = spawnLauncher(
		['--port', String(port), '--host', '127.0.0.1', '--origin', httpsOrigin],
		{ DATABASE_PATH: databasePath }
	);
	try {
		await waitForHttp(localUrl, launcher);
		assert.match(launcher.getOutput(), /Origin:\s+https:\/\/invoices\.example\.test/);
		const session = await login(localUrl, httpsOrigin);
		assert.match(session.cookieHeader, /(?:^|;\s*)Secure\b/i);
		assert.match(session.cookieHeader, /HttpOnly/i);
	} finally {
		await stopProcess(launcher.child);
		rmSync(rootDir, { recursive: true, force: true });
	}
});

test('launcher rejects invalid arguments and prints help', () => {
	const run = (args: string[]) =>
		spawnSync(process.execPath, ['scripts/start-server.mjs', ...args], {
			cwd: REPO_ROOT,
			encoding: 'utf8'
		});

	const help = run(['--help']);
	assert.equal(help.status, 0);
	assert.match(help.stdout, /--lan/);
	assert.match(help.stdout, /--origin/);

	for (const args of [['--port', 'abc'], ['--origin', 'ftp://example.test'], ['--bogus']]) {
		const result = run(args);
		assert.notEqual(result.status, 0, `Expected failure for ${args.join(' ')}`);
	}
});

test('LAN mode detects a private address and serves HTTP login', async (t) => {
	if (!hasPrivateLanInterface()) {
		t.skip('No private IPv4 LAN interface is available.');
		return;
	}

	const rootDir = createTempDir();
	const { databasePath } = setupTestDatabase(rootDir);
	const port = await getFreePort();
	const launcher = spawnLauncher(['--lan', '--port', String(port)], {
		DATABASE_PATH: databasePath
	});
	try {
		const start = Date.now();
		while (Date.now() - start < 10000 && !/Origin:\s+http:\/\//.test(launcher.getOutput())) {
			if (launcher.child.exitCode !== null) {
				throw new Error(`${launcher.getOutput()}\n${launcher.getError()}`);
			}
			await new Promise((resolvePromise) => setTimeout(resolvePromise, 100));
		}
		const output = launcher.getOutput();
		const origin = output.match(/Origin:\s+(http:\/\/\S+)/)?.[1];
		assert.ok(origin, `No Origin shown in launcher output:\n${output}`);
		assert.match(output, new RegExp(`Bind:\\s+0\\.0\\.0\\.0:${port}`));
		assert.match(output, /LAN mode serves over plain HTTP/);

		await waitForHttp(origin, launcher);
		const session = await login(origin);
		assert.doesNotMatch(session.cookieHeader, /(?:^|;\s*)Secure\b/i);
		const admin = await httpRequest(origin, '/admin', { cookie: session.cookie });
		assert.equal(admin.status, 200);
		assert.match(admin.text, /Your workspace/);
	} finally {
		await stopProcess(launcher.child);
		rmSync(rootDir, { recursive: true, force: true });
	}
});

// Ensure launcher paths resolve regardless of the working directory used by the test runner.
assert.equal(resolve(REPO_ROOT, 'scripts/start-server.mjs').endsWith('start-server.mjs'), true);
