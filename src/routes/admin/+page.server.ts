import { redirect } from '@sveltejs/kit';
import { clearSessionCookie, invalidateSession } from '../../lib/server/auth';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
	if (!locals.admin) {
		redirect(303, '/login');
	}

	return { adminEmail: locals.admin.email };
};

export const actions: Actions = {
	logout: ({ cookies, locals }) => {
		if (locals.session) {
			invalidateSession(locals.session.id);
		}

		clearSessionCookie(cookies);
		redirect(303, '/login');
	}
};
