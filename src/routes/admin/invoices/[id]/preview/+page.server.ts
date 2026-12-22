import { eq } from 'drizzle-orm';
import { error, redirect } from '@sveltejs/kit';
import { db } from '../../../../../lib/server/db/index';
import { clients, invoices } from '../../../../../lib/server/db/schema';
import {
	buildInvoiceDocumentData,
	getInvoiceDocumentItems,
	issuerFromBusinessSettings
} from '../../../../../lib/server/invoice-documents';
import { getBusinessSettings } from '../../../../../lib/server/settings';
import type { PageServerLoad } from './$types';

function parseInvoiceId(value: string): number {
	const id = Number(value);
	if (!Number.isSafeInteger(id) || id <= 0) {
		error(404, 'Invoice not found.');
	}
	return id;
}

export const load: PageServerLoad = ({ params }) => {
	const id = parseInvoiceId(params.id);
	const invoice = db.select().from(invoices).where(eq(invoices.id, id)).get();
	if (!invoice) {
		error(404, 'Invoice not found.');
	}
	if (invoice.status !== 'draft') {
		redirect(303, `/admin/invoices/${id}`);
	}

	const client = db
		.select({
			name: clients.name,
			company: clients.company,
			address: clients.address,
			email: clients.email
		})
		.from(clients)
		.where(eq(clients.id, invoice.clientId))
		.get();
	if (!client) {
		error(500, 'This draft is missing its client details.');
	}

	const business = getBusinessSettings();
	const document = buildInvoiceDocumentData(
		invoice,
		issuerFromBusinessSettings(business),
		client,
		getInvoiceDocumentItems(id)
	);

	return {
		invoiceId: invoice.id,
		clientName: client.name,
		document
	};
};
