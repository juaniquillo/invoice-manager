import { redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ locals, url }) => {
	// The hook already protects /admin, so this is a defensive check for the layout itself.
	if (!locals.admin) {
		const next = `${url.pathname}${url.search}`;
		redirect(303, `/login?next=${encodeURIComponent(next)}`);
	}

	return { adminEmail: locals.admin.email };
};
