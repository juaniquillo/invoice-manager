import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync, rmSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type Browser } from 'playwright-core';
import { INVOICE_LANGUAGES, INVOICE_TEMPLATES } from '../src/lib/invoices';

const REPO_ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const OUTPUT_DIR = join(REPO_ROOT, 'static', 'showcase');
const CAPTURE_WIDTH = 860;
const CAPTURE_HEIGHT = 1113;
const CAPTURE_SCALE = 2;

async function getFreePort(): Promise<number> {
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
	if (!port) throw new Error('Could not allocate a local port for the capture server.');
	return port;
}

function stopServer(server: ChildProcess): Promise<void> {
	if (server.exitCode !== null) return Promise.resolve();
	return new Promise((resolvePromise) => {
		const timeout = setTimeout(() => {
			server.kill('SIGKILL');
			resolvePromise();
		}, 2500);
		server.once('exit', () => {
			clearTimeout(timeout);
			resolvePromise();
		});
		server.kill();
	});
}

async function waitForServer(
	url: string,
	server: ChildProcess,
	getOutput: () => string,
	getError: () => string
): Promise<void> {
	const deadline = Date.now() + 15_000;
	while (Date.now() < deadline) {
		if (server.exitCode !== null) {
			throw new Error(`Capture server exited early.\n${getOutput()}\n${getError()}`);
		}
		try {
			const response = await fetch(url, { redirect: 'manual' });
			if (response.status < 500) return;
		} catch {
			// Server is still starting.
		}
		await new Promise((resolvePromise) => setTimeout(resolvePromise, 150));
	}
	throw new Error(`Timed out waiting for the capture server.\n${getOutput()}\n${getError()}`);
}

async function launchBrowser(): Promise<Browser> {
	const executablePath = process.env.SHOWCASE_BROWSER_PATH?.trim();
	const args = ['--hide-scrollbars', '--force-color-profile=srgb'];

	if (executablePath) {
		if (!existsSync(executablePath)) {
			throw new Error(`SHOWCASE_BROWSER_PATH does not exist: ${executablePath}`);
		}
		return chromium.launch({ headless: true, executablePath, args });
	}

	const preferredChannel = process.env.SHOWCASE_BROWSER_CHANNEL?.trim();
	const channels = [...new Set([preferredChannel, 'chrome', 'msedge'].filter(Boolean) as string[])];
	let lastError: unknown;

	for (const channel of channels) {
		try {
			return await chromium.launch({ headless: true, channel, args });
		} catch (error) {
			lastError = error;
		}
	}

	throw new Error(
		`Could not launch an installed Chrome or Edge browser. Set SHOWCASE_BROWSER_PATH to a Chromium executable.${
			lastError instanceof Error ? `\n${lastError.message}` : ''
		}`
	);
}

const buildEntry = join(REPO_ROOT, 'build');
if (!existsSync(buildEntry)) {
	throw new Error('Run "npm run build" before generating showcase images.');
}

await mkdir(OUTPUT_DIR, { recursive: true });

const port = await getFreePort();
const baseUrl = `http://127.0.0.1:${port}`;
const captureDatabasePath = join(tmpdir(), `invoice-manager-showcase-${process.pid}.sqlite`);
let serverOutput = '';
let serverError = '';
const server = spawn(
	process.execPath,
	['scripts/start-server.mjs', '--port', String(port), '--host', '127.0.0.1', '--origin', baseUrl],
	{
		cwd: REPO_ROOT,
		env: {
			...process.env,
			DATABASE_PATH: captureDatabasePath,
			SHOWCASE_CAPTURE: '1'
		},
		stdio: ['ignore', 'pipe', 'pipe']
	}
);
server.stdout?.on('data', (chunk: Buffer) => {
	serverOutput += chunk.toString();
});
server.stderr?.on('data', (chunk: Buffer) => {
	serverError += chunk.toString();
});

let browser: Browser | undefined;

try {
	await waitForServer(
		`${baseUrl}/showcase/classic/en`,
		server,
		() => serverOutput,
		() => serverError
	);
	browser = await launchBrowser();
	const context = await browser.newContext({
		viewport: {
			width: CAPTURE_WIDTH + 100,
			height: CAPTURE_HEIGHT + 100
		},
		deviceScaleFactor: 1,
		locale: 'en-US',
		colorScheme: 'light',
		reducedMotion: 'reduce'
	});
	const page = await context.newPage();
	const cdp = await context.newCDPSession(page);
	await cdp.send('Emulation.setDefaultBackgroundColorOverride', {
		color: { r: 0, g: 0, b: 0, a: 0 }
	});

	let totalBytes = 0;

	for (const template of INVOICE_TEMPLATES) {
		for (const language of INVOICE_LANGUAGES) {
			await page.goto(`${baseUrl}/showcase/${template.id}/${language.id}`, {
				waitUntil: 'networkidle'
			});
			await page.evaluate(() => document.fonts.ready);
			await page.evaluate(
				() =>
					new Promise<void>((resolvePromise) => {
						requestAnimationFrame(() => resolvePromise());
					})
			);

			const sheet = page.locator('[data-template]');
			await sheet.waitFor({ state: 'visible' });
			const box = await sheet.boundingBox();
			if (!box) throw new Error(`No invoice sheet rendered for ${template.id}/${language.id}.`);
			if (
				Math.abs(box.width - CAPTURE_WIDTH) > 0.5 ||
				Math.abs(box.height - CAPTURE_HEIGHT) > 0.5
			) {
				throw new Error(
					`Unexpected capture size for ${template.id}/${language.id}: ${box.width}×${box.height}. Expected ${CAPTURE_WIDTH}×${CAPTURE_HEIGHT}.`
				);
			}

			const screenshot = await cdp.send('Page.captureScreenshot', {
				format: 'webp',
				quality: 92,
				fromSurface: true,
				captureBeyondViewport: true,
				clip: {
					x: box.x,
					y: box.y,
					width: box.width,
					height: box.height,
					scale: CAPTURE_SCALE
				}
			});
			const image = Buffer.from(screenshot.data, 'base64');
			if (image.subarray(0, 4).toString('ascii') !== 'RIFF') {
				throw new Error(`Browser did not return a WebP image for ${template.id}/${language.id}.`);
			}

			const filename = `${template.id}-${language.id}.webp`;
			await writeFile(join(OUTPUT_DIR, filename), image);
			totalBytes += image.byteLength;
			console.log(`Wrote static/showcase/${filename} (${Math.round(image.byteLength / 1024)} KB)`);
		}
	}

	console.log(
		`Generated ${INVOICE_TEMPLATES.length * INVOICE_LANGUAGES.length} showcase images (${(totalBytes / 1024 / 1024).toFixed(2)} MB).`
	);
} finally {
	if (browser) await browser.close();
	await stopServer(server);
	for (const suffix of ['', '-wal', '-shm']) {
		rmSync(`${captureDatabasePath}${suffix}`, { force: true });
	}
}
