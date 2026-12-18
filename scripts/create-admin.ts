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
				'Define ADMIN_EMAIL y ADMIN_PASSWORD juntos, o ejecuta el comando sin variables para usar el modo interactivo.'
			);
		}
		return { email: envEmail, password: envPassword };
	}

	// Si la entrada viene por una tubería, leemos tres líneas: correo,
	// contraseña y confirmación.
	if (!stdin.isTTY || !stdout.isTTY) {
		const chunks: Buffer[] = [];
		for await (const chunk of stdin as AsyncIterable<Buffer | string>) {
			chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
		}
		const [email = '', password = '', confirmation = ''] = Buffer.concat(chunks)
			.toString('utf8')
			.split(/\r?\n/);

		if (password !== confirmation) {
			throw new Error('Las contraseñas no coinciden.');
		}

		return { email: email.trim(), password };
	}

	// En una terminal real ocultamos la contraseña mientras se escribe.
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
		const email = (await rl.question('Correo del administrador: ')).trim();
		const password = await askHidden(`Contraseña (mínimo ${PASSWORD_MIN_LENGTH} caracteres): `);
		const confirmation = await askHidden('Repite la contraseña: ');

		if (password !== confirmation) {
			throw new Error('Las contraseñas no coinciden.');
		}

		return { email, password };
	} finally {
		rl.close();
	}
}

async function main(): Promise<void> {
	const existing = db.select({ id: adminUsers.id }).from(adminUsers).limit(1).get();
	if (existing) {
		throw new Error('Ya existe una cuenta de administrador. Solo se permite una cuenta.');
	}

	const { email: rawEmail, password } = await promptForCredentials();
	const email = normalizeEmail(rawEmail);

	if (!isValidEmail(email)) {
		throw new Error('El correo no tiene un formato válido.');
	}
	if (password.length < PASSWORD_MIN_LENGTH) {
		throw new Error(`La contraseña debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres.`);
	}

	const passwordHash = await hashPassword(password);
	db.insert(adminUsers).values({ email, passwordHash }).run();

	console.log(`Cuenta de administrador creada: ${email}`);
	console.log(`Base de datos: ${databasePath}`);
}

try {
	await main();
} catch (error) {
	console.error(
		`\nNo se pudo crear el administrador: ${error instanceof Error ? error.message : String(error)}`
	);
	process.exitCode = 1;
} finally {
	sqlite.close();
}
