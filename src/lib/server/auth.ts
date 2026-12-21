import type { Cookies } from '@sveltejs/kit';
import { and, eq, gt, lt } from 'drizzle-orm';
import { createHash, randomBytes } from 'node:crypto';
import { db } from './db/index';
import { adminUsers, sessions } from './db/schema';
import { normalizeEmail } from './email';

export const SESSION_COOKIE_NAME = 'admin_session';

/** Thirty days. */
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
 * Creates a new session. The raw token is only returned for the cookie;
 * SQLite stores only its SHA-256 hash.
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

export function setSessionCookie(
	cookies: Cookies,
	token: string,
	expiresAt: Date,
	secure: boolean
): void {
	// Pass secure explicitly from the request protocol so LAN access over
	// plain HTTP works while HTTPS deployments keep Secure cookies.
	cookies.set(SESSION_COOKIE_NAME, token, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure,
		expires: expiresAt
	});
}

export function clearSessionCookie(cookies: Cookies, secure: boolean): void {
	cookies.delete(SESSION_COOKIE_NAME, { path: '/', secure });
}
