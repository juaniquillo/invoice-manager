import { fail, redirect } from '@sveltejs/kit';
import { createSession, findAdminByEmail, setSessionCookie } from '../../lib/server/auth';
import { normalizeEmail } from '../../lib/server/email';
import { verifyPassword } from '../../lib/server/password';
import type { Actions, PageServerLoad } from './$types';

function readString(formData: FormData, key: string): string {
	const value = formData.get(key);
	return typeof value === 'string' ? value : '';
}

function safeAdminRedirect(next: string | null): string {
	if (next && /^\/admin(?:[/?#]|$)/.test(next)) {
		return next;
	}
	return '/admin';
}

export const load: PageServerLoad = ({ locals }) => {
	if (locals.admin) {
		redirect(303, '/admin');
	}
	return {};
};

export const actions: Actions = {
	default: async ({ request, cookies, url }) => {
		const formData = await request.formData();
		const email = normalizeEmail(readString(formData, 'email'));
		const password = readString(formData, 'password');

		if (!email || !password) {
			return fail(400, { email, error: 'Enter your email and password.' });
		}

		const admin = findAdminByEmail(email);
		const passwordValid = admin ? await verifyPassword(admin.passwordHash, password) : false;

		if (!admin || !passwordValid) {
			return fail(400, { email, error: 'Incorrect email or password.' });
		}

		const { token, expiresAt } = createSession(admin.id);
		setSessionCookie(cookies, token, expiresAt, url.protocol === 'https:');

		redirect(303, safeAdminRedirect(url.searchParams.get('next')));
	}
};
