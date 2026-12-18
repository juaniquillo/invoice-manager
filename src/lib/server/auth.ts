import type { Cookies } from '@sveltejs/kit';
import { and, eq, gt, lt } from 'drizzle-orm';
import { createHash, randomBytes } from 'node:crypto';
import { db } from './db/index';
import { adminUsers, sessions } from './db/schema';
import { normalizeEmail } from './email';

export const SESSION_COOKIE_NAME = 'admin_session';

/** Treinta días. */
const SESSION_DURATION_MS = 1000 * 60 * 60 * 24 * 30;

export interface AuthContext {
	admin: {
		id: number;
		email: string;
	};
	session: {
		id: number;
		expiresAt: Date;
	};
}

function hashSessionToken(token: string): string {
	return createHash('sha256').update(token).digest('hex');
}

export function findAdminByEmail(email: string) {
	return db
		.select()
		.from(adminUsers)
		.where(eq(adminUsers.email, normalizeEmail(email)))
		.get();
}

/**
 * Crea una sesión nueva. El token original solo se entrega para la cookie;
 * en SQLite se guarda únicamente su hash SHA-256.
 */
export function createSession(adminUserId: number): { token: string; expiresAt: Date } {
	const token = randomBytes(32).toString('base64url');
	const tokenHash = hashSessionToken(token);
	const now = new Date();
	const expiresAt = new Date(now.getTime() + SESSION_DURATION_MS);

	db.transaction((tx) => {
		tx.delete(sessions).where(lt(sessions.expiresAt, now)).run();
		tx.insert(sessions).values({ tokenHash, adminUserId, expiresAt }).run();
	});

	return { token, expiresAt };
}

export function validateSessionToken(token: string): AuthContext | null {
	const now = new Date();

	const row = db
		.select({
			sessionId: sessions.id,
			sessionExpiresAt: sessions.expiresAt,
			adminId: adminUsers.id,
			adminEmail: adminUsers.email
		})
		.from(sessions)
		.innerJoin(adminUsers, eq(sessions.adminUserId, adminUsers.id))
		.where(and(eq(sessions.tokenHash, hashSessionToken(token)), gt(sessions.expiresAt, now)))
		.get();

	if (!row) return null;

	return {
		admin: { id: row.adminId, email: row.adminEmail },
		session: { id: row.sessionId, expiresAt: row.sessionExpiresAt }
	};
}

export function invalidateSession(sessionId: number): void {
	db.delete(sessions).where(eq(sessions.id, sessionId)).run();
}

export function setSessionCookie(cookies: Cookies, token: string, expiresAt: Date): void {
	// SvelteKit aplica por defecto httpOnly, sameSite 'lax' y secure (excepto en
	// desarrollo o sobre http://localhost), además de path '/'.
	cookies.set(SESSION_COOKIE_NAME, token, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		expires: expiresAt
	});
}

export function clearSessionCookie(cookies: Cookies): void {
	cookies.delete(SESSION_COOKIE_NAME, { path: '/' });
}
