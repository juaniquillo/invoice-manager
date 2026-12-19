import { fail, redirect } from '@sveltejs/kit';
import { readClientForm, validateClientForm } from '../../../../lib/server/clients';
import { db } from '../../../../lib/server/db/index';
import { clients } from '../../../../lib/server/db/schema';
import type { Actions, PageServerLoad } from './$types';

const EMPTY_VALUES = { name: '', company: '', address: '', email: '' };

export const load: PageServerLoad = () => {
	return { values: EMPTY_VALUES };
};

export const actions: Actions = {
	save: async ({ request }) => {
		const values = readClientForm(await request.formData());
		const errors = validateClientForm(values);

		if (Object.keys(errors).length > 0) {
			return fail(400, {
				values,
				errors,
				message: 'Please fix the highlighted fields.'
			});
		}

		const now = new Date();
		db.insert(clients)
			.values({
				name: values.name,
				company: values.company,
				address: values.address,
				email: values.email,
				createdAt: now,
				updatedAt: now
			})
			.run();

		redirect(303, '/admin/clients?notice=created');
	}
};
