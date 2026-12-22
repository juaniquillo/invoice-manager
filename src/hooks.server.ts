import { redirect } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import { SESSION_COOKIE_NAME, clearSessionCookie, validateSessionToken } from './lib/server/auth';

function isAdminPath(pathname: string): boolean {
	return pathname === '/admin' || pathname.startsWith('/admin/');
}

export const handle: Handle = ({ event, resolve }) => {
	event.locals.admin = null;
	event.locals.session = null;

	const token = event.cookies.get(SESSION_COOKIE_NAME);
	if (token) {
		const auth = validateSessionToken(token);
		if (auth) {
			event.locals.admin = auth.admin;
			event.locals.session = auth.session;
		} else {
			clearSessionCookie(event.cookies, event.url.protocol === 'https:');
		}
	}

	const { pathname, search } = event.url;

	if (isAdminPath(pathname) && !event.locals.admin) {
		const next = `${pathname}${search}`;
		redirect(303, `/login?next=${encodeURIComponent(next)}`);
	}

	if (pathname === '/login' && event.locals.admin) {
		redirect(303, '/admin');
	}

	return resolve(event);
};
