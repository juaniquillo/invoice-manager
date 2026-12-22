import { and, count, eq, isNotNull, isNull } from 'drizzle-orm';
import { redirect } from '@sveltejs/kit';
import { clearSessionCookie, invalidateSession } from '../../lib/server/auth';
import { db } from '../../lib/server/db/index';
import { clients, invoices } from '../../lib/server/db/schema';
import { getBusinessSettings, isBusinessProfileReady } from '../../lib/server/settings';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = () => {
	const activeClients =
		db.select({ value: count() }).from(clients).where(isNull(clients.archivedAt)).get()?.value ?? 0;

	const issuedInvoices =
		db
			.select({ value: count() })
			.from(invoices)
			.where(and(eq(invoices.status, 'issued'), isNull(invoices.voidedAt)))
			.get()?.value ?? 0;

	const draftInvoices =
		db.select({ value: count() }).from(invoices).where(eq(invoices.status, 'draft')).get()?.value ??
		0;

	const voidedInvoices =
		db
			.select({ value: count() })
			.from(invoices)
			.where(and(eq(invoices.status, 'issued'), isNotNull(invoices.voidedAt)))
			.get()?.value ?? 0;

	const business = getBusinessSettings();

	return {
		stats: { activeClients, issuedInvoices, draftInvoices, voidedInvoices },
		profileReady: isBusinessProfileReady(business),
		invoicePrefix: business.invoicePrefix
	};
};

export const actions: Actions = {
	logout: ({ cookies, locals, url }) => {
		if (locals.session) {
			invalidateSession(locals.session.id);
		}

		clearSessionCookie(cookies, url.protocol === 'https:');
		redirect(303, '/login');
	}
};
