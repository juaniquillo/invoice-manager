import { count, eq } from 'drizzle-orm';
import { error, fail, redirect } from '@sveltejs/kit';
import {
	readClientForm,
	toClientFormValues,
	validateClientForm
} from '../../../../../lib/server/clients';
import { db } from '../../../../../lib/server/db/index';
import { clients, invoices } from '../../../../../lib/server/db/schema';
import type { Actions, PageServerLoad } from './$types';

function parseClientId(value: string): number {
	const id = Number(value);
	if (!Number.isSafeInteger(id) || id <= 0) {
		error(404, 'Client not found.');
	}
	return id;
}

export const load: PageServerLoad = ({ params }) => {
	const id = parseClientId(params.id);
	const client = db.select().from(clients).where(eq(clients.id, id)).get();
	if (!client) {
		error(404, 'Client not found.');
	}

	const invoiceCount =
		db.select({ value: count() }).from(invoices).where(eq(invoices.clientId, id)).get()?.value ?? 0;

	return {
		values: toClientFormValues(client),
		client: {
			id: client.id,
			archived: client.archivedAt !== null,
			invoiceCount
		}
	};
};

export const actions: Actions = {
	save: async ({ params, request }) => {
		const id = parseClientId(params.id);
		const existing = db
			.select({ id: clients.id, archivedAt: clients.archivedAt })
			.from(clients)
			.where(eq(clients.id, id))
			.get();
		if (!existing) {
			error(404, 'Client not found.');
		}

		const values = readClientForm(await request.formData());
		const errors = validateClientForm(values);

		if (Object.keys(errors).length > 0) {
			return fail(400, {
				values,
				errors,
				message: 'Please fix the highlighted fields.'
			});
		}

		db.update(clients)
			.set({
				name: values.name,
				company: values.company,
				address: values.address,
				email: values.email,
				updatedAt: new Date()
			})
			.where(eq(clients.id, id))
			.run();

		if (existing.archivedAt !== null) {
			redirect(303, '/admin/clients?status=archived&notice=updated');
		}
		redirect(303, '/admin/clients?notice=updated');
	},

	archive: ({ params }) => {
		const id = parseClientId(params.id);
		const existing = db
			.select({ id: clients.id, archivedAt: clients.archivedAt })
			.from(clients)
			.where(eq(clients.id, id))
			.get();
		if (!existing) {
			error(404, 'Client not found.');
		}

		if (existing.archivedAt === null) {
			const now = new Date();
			db.update(clients).set({ archivedAt: now, updatedAt: now }).where(eq(clients.id, id)).run();
		}

		redirect(303, '/admin/clients?status=archived&notice=archived');
	},

	restore: ({ params }) => {
		const id = parseClientId(params.id);
		const existing = db
			.select({ id: clients.id, archivedAt: clients.archivedAt })
			.from(clients)
			.where(eq(clients.id, id))
			.get();
		if (!existing) {
			error(404, 'Client not found.');
		}

		if (existing.archivedAt !== null) {
			db.update(clients)
				.set({ archivedAt: null, updatedAt: new Date() })
				.where(eq(clients.id, id))
				.run();
		}

		redirect(303, '/admin/clients?notice=restored');
	}
};
