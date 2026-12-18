import { argon2id, hash, verify, type HashOptions } from 'argon2';

export const PASSWORD_MIN_LENGTH = 12;

// Parámetros recomendados por OWASP para Argon2id (19 MiB, 2 iteraciones, 1 hilo).
const HASH_OPTIONS: HashOptions = {
	type: argon2id,
	memoryCost: 19456,
	timeCost: 2,
	parallelism: 1
};

export function hashPassword(password: string): Promise<string> {
	return hash(password, HASH_OPTIONS);
}

export function verifyPassword(passwordHash: string, password: string): Promise<boolean> {
	return verify(passwordHash, password);
}
