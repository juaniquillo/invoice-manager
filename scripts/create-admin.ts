import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { Writable } from 'node:stream';
import { createDatabase } from '../src/lib/server/db/client';
import { adminUsers } from '../src/lib/server/db/schema';
import { normalizeEmail } from '../src/lib/server/email';
import { PASSWORD_MIN_LENGTH, hashPassword } from '../src/lib/server/password';

const { db, sqlite, databasePath } = createDatabase();

function isValidEmail(email: string): boolean {
	return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function promptForCredentials(): Promise<{ email: string; password: string }> {
	const envEmail = process.env.ADMIN_EMAIL?.trim();
	const envPassword = process.env.ADMIN_PASSWORD;

	if (envEmail || envPassword) {
		if (!envEmail || !envPassword) {
			throw new Error(
				'Set ADMIN_EMAIL and ADMIN_PASSWORD together, or run the command without variables to use interactive mode.'
			);
		}
		return { email: envEmail, password: envPassword };
	}

	// When input is piped, read three lines: email, password, and confirmation.
	if (!stdin.isTTY || !stdout.isTTY) {
		const chunks: Buffer[] = [];
		for await (const chunk of stdin as AsyncIterable<Buffer | string>) {
			chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
		}
		const [email = '', password = '', confirmation = ''] = Buffer.concat(chunks)
			.toString('utf8')
			.split(/\r?\n/);

		if (password !== confirmation) {
			throw new Error('Passwords do not match.');
		}

		return { email: email.trim(), password };
	}

	// In a real terminal, hide the password while it is typed.
	let muted = false;
	const maskedOutput = new Writable({
		write(
			chunk: string | Uint8Array,
			_encoding: BufferEncoding,
			callback: (error?: Error | null) => void
		) {
			if (!muted) stdout.write(chunk);
			callback();
		}
	});
	const rl = createInterface({
		input: stdin,
		output: maskedOutput,
		terminal: true
	});

	async function askHidden(prompt: string): Promise<string> {
		stdout.write(prompt);
		muted = true;
		const answer = await rl.question('');
		muted = false;
		stdout.write('\n');
		return answer;
	}

	try {
		const email = (await rl.question('Administrator email: ')).trim();
		const password = await askHidden(`Password (minimum ${PASSWORD_MIN_LENGTH} characters): `);
		const confirmation = await askHidden('Repeat password: ');

		if (password !== confirmation) {
			throw new Error('Passwords do not match.');
		}

		return { email, password };
	} finally {
		rl.close();
	}
}

async function main(): Promise<void> {
	const existing = db.select({ id: adminUsers.id }).from(adminUsers).limit(1).get();
	if (existing) {
		throw new Error('An administrator account already exists. Only one account is allowed.');
	}

	const { email: rawEmail, password } = await promptForCredentials();
	const email = normalizeEmail(rawEmail);

	if (!isValidEmail(email)) {
		throw new Error('Enter a valid email address.');
	}
	if (password.length < PASSWORD_MIN_LENGTH) {
		throw new Error(`Password must be at least ${PASSWORD_MIN_LENGTH} characters long.`);
	}

	const passwordHash = await hashPassword(password);
	db.insert(adminUsers).values({ email, passwordHash }).run();

	console.log(`Administrator account created: ${email}`);
	console.log(`Database: ${databasePath}`);
}

try {
	await main();
} catch (error) {
	console.error(
		`\nCould not create the administrator: ${error instanceof Error ? error.message : String(error)}`
	);
	process.exitCode = 1;
} finally {
	sqlite.close();
}
