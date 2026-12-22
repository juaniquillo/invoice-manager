import { existsSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const HELP = `Usage: node scripts/start-server.mjs [options]

Starts the adapter-node production build. Run "npm run build" first.

Options:
  --lan             Bind 0.0.0.0 and use the detected LAN IPv4 address as ORIGIN
  --host <host>     Override HOST (default: 127.0.0.1, or 0.0.0.0 with --lan)
  --port <port>     Override PORT (default: 3000)
  --origin <url>    Override ORIGIN (for example http://192.168.0.12:3000)
  --help            Show this help

Environment variables HOST, PORT, and ORIGIN are used when flags are omitted.
`;

/**
 * @param {string} message
 * @returns {never}
 */
function fail(message) {
	console.error(message);
	process.exit(1);
}

/**
 * @param {string[]} argv
 * @returns {{ lan: boolean; host?: string; port?: string; origin?: string; help: boolean }}
 */
function parseArgs(argv) {
	/** @type {{ lan: boolean; host: string | undefined; port: string | undefined; origin: string | undefined; help: boolean }} */
	const options = { lan: false, host: undefined, port: undefined, origin: undefined, help: false };

	for (let index = 0; index < argv.length; index += 1) {
		const arg = argv[index];
		if (arg === '--lan') {
			options.lan = true;
		} else if (arg === '--help' || arg === '-h') {
			options.help = true;
		} else if (arg === '--host' || arg === '--port' || arg === '--origin') {
			const value = argv[index + 1];
			if (!value || value.startsWith('--')) fail(`Missing value for ${arg}.`);
			const key = arg.slice(2);
			if (key === 'host' || key === 'port' || key === 'origin') options[key] = value;
			index += 1;
		} else if (
			arg.startsWith('--host=') ||
			arg.startsWith('--port=') ||
			arg.startsWith('--origin=')
		) {
			const [name, ...rest] = arg.slice(2).split('=');
			const value = rest.join('=');
			if (!value) fail(`Missing value for --${name}.`);
			if (name === 'host' || name === 'port' || name === 'origin') options[name] = value;
		} else {
			fail(`Unknown argument: ${arg}\n\n${HELP}`);
		}
	}

	return options;
}

/**
 * @param {string} address
 * @returns {number | null}
 */
function privateIpv4Rank(address) {
	if (address.startsWith('192.168.')) return 0;
	if (address.startsWith('10.')) return 1;
	if (/^172\.(1[6-9]|2\d|3[01])\./.test(address)) return 2;
	if (/^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(address)) return 3;
	return null;
}

/**
 * @returns {Array<{ name: string; address: string; rank: number }>}
 */
function findLanCandidates() {
	const candidates = [];

	for (const [name, addresses] of Object.entries(networkInterfaces())) {
		for (const address of addresses ?? []) {
			if (address.family !== 'IPv4' || address.internal) continue;
			const rank = privateIpv4Rank(address.address);
			if (rank === null) continue;
			const virtualPenalty =
				/vethernet|wsl|docker|hyper-v|vmware|virtualbox|loopback|tailscale|zerotier|vpn|tap|tun/i.test(
					name
				)
					? 10
					: 0;
			candidates.push({
				name,
				address: address.address,
				rank: rank + virtualPenalty
			});
		}
	}

	return candidates.sort((first, second) => first.rank - second.rank);
}

/**
 * @param {string} host
 * @returns {boolean}
 */
function isLoopback(host) {
	return host === '127.0.0.1' || host === 'localhost' || host === '::1';
}

/**
 * @param {string} host
 * @returns {boolean}
 */
function isWildcard(host) {
	return host === '0.0.0.0' || host === '::' || host === '';
}

/**
 * @param {string} rawOrigin
 * @returns {string}
 */
function parseOrigin(rawOrigin) {
	/** @type {URL} */
	let url;
	try {
		url = new URL(rawOrigin);
	} catch {
		return fail(`Invalid ORIGIN URL: ${rawOrigin}`);
	}
	if (url.protocol !== 'http:' && url.protocol !== 'https:') {
		fail(`ORIGIN must use http:// or https:// (received: ${rawOrigin}).`);
	}
	if (url.username || url.password || url.search || url.hash) {
		fail(`ORIGIN must be a plain scheme, host, and optional port (received: ${rawOrigin}).`);
	}
	if (url.pathname !== '/' && url.pathname !== '') {
		fail(`ORIGIN must not include a path (received: ${rawOrigin}).`);
	}
	return url.origin;
}

const options = parseArgs(process.argv.slice(2));
if (options.help) {
	console.log(HELP);
	process.exit(0);
}

const host = (
	options.host ??
	process.env.HOST?.trim() ??
	(options.lan ? '0.0.0.0' : '127.0.0.1')
).trim();

const rawPort = (options.port ?? process.env.PORT?.trim() ?? '3000').trim();
if (!/^\d+$/.test(rawPort)) fail(`Invalid port: ${rawPort}`);
const port = Number(rawPort);
if (!Number.isSafeInteger(port) || port < 1 || port > 65535) {
	fail(`Port must be between 1 and 65535 (received: ${rawPort}).`);
}

const networkMode = options.lan || isWildcard(host) || (!isLoopback(host) && host !== 'localhost');
const lanCandidates = networkMode ? findLanCandidates() : [];

/** @type {string} */
let origin;
/** @type {{ name: string; address: string; rank: number } | undefined} */
let detectedLan;
const explicitOrigin = options.origin ?? process.env.ORIGIN?.trim();

if (explicitOrigin) {
	origin = parseOrigin(explicitOrigin);
} else if (networkMode) {
	if (isWildcard(host)) {
		if (lanCandidates.length === 0) {
			fail(
				'Could not detect a private LAN IPv4 address. Pass --origin http://<your-ip>:<port> explicitly.'
			);
		}
		detectedLan = lanCandidates[0];
		origin = `http://${detectedLan.address}:${port}`;
	} else {
		origin = parseOrigin(`http://${host}:${port}`);
	}
} else {
	origin = `http://localhost:${port}`;
}

const buildEntry = resolve('build/index.js');
if (!existsSync(buildEntry)) {
	fail('No production build found. Run "npm run build" first.');
}

const localHost = isLoopback(host) || isWildcard(host) ? 'localhost' : host;
console.log('Invoice Manager production server');
console.log(`  Bind:    ${host}:${port}`);
console.log(`  Origin:  ${origin}`);
console.log(`  Local:   http://${localHost}:${port}`);
if (isWildcard(host) && lanCandidates.length > 0) {
	for (const candidate of lanCandidates) {
		const marker = candidate.address === detectedLan?.address ? ' (selected for ORIGIN)' : '';
		console.log(`  Network: http://${candidate.address}:${port} [${candidate.name}]${marker}`);
	}
} else if (!isLoopback(host) && !isWildcard(host)) {
	console.log(`  Network: http://${host}:${port}`);
}
console.log(`  Data:    ${process.env.DATABASE_PATH?.trim() || 'data/invoices.sqlite'}`);
if (networkMode) {
	console.log('');
	console.log('LAN mode serves over plain HTTP. Use it only on a trusted local network.');
	console.log('The browser address should match the Origin shown above.');
}
console.log('');

process.env.HOST = host;
process.env.PORT = String(port);
process.env.ORIGIN = origin;

try {
	await import(pathToFileURL(buildEntry).href);
} catch (error) {
	console.error(error instanceof Error ? error.message : String(error));
	process.exit(1);
}
