import { asc, eq } from 'drizzle-orm';
import { error, redirect } from '@sveltejs/kit';
import {
	DEFAULT_INVOICE_TEMPLATE,
	isInvoiceTemplateId,
	type InvoiceDocumentData
} from '../../../../lib/invoices';
import { db } from '../../../../lib/server/db/index';
import { invoiceItems, invoices } from '../../../../lib/server/db/schema';
import type { PageServerLoad } from './$types';

const NOTICES = {
	locked: {
		text: 'Issued invoices are locked. You can still preview and download a copy below.',
		tone: 'info'
	},
	issued: {
		text: 'Invoice issued and locked. You can preview and download a copy below.',
		tone: 'success'
	}
} as const;

function parseInvoiceId(value: string): number {
	const id = Number(value);
	if (!Number.isSafeInteger(id) || id <= 0) {
		error(404, 'Invoice not found.');
	}
	return id;
}

export const load: PageServerLoad = ({ params, url }) => {
	const id = parseInvoiceId(params.id);
	const invoice = db.select().from(invoices).where(eq(invoices.id, id)).get();
	if (!invoice) {
		error(404, 'Invoice not found.');
	}

	if (invoice.status === 'draft') {
		redirect(303, `/admin/invoices/${id}/edit`);
	}

	const issuer = invoice.issuerSnapshot;
	const client = invoice.clientSnapshot;
	if (!issuer || !client) {
		error(500, 'This issued invoice is missing its saved snapshot details.');
	}

	const items = db
		.select({
			title: invoiceItems.title,
			description: invoiceItems.description,
			quantityMilli: invoiceItems.quantityMilli,
			unitPriceCents: invoiceItems.unitPriceCents,
			amountCents: invoiceItems.amountCents
		})
		.from(invoiceItems)
		.where(eq(invoiceItems.invoiceId, id))
		.orderBy(asc(invoiceItems.position))
		.all();

	const document: InvoiceDocumentData = {
		template: isInvoiceTemplateId(invoice.template) ? invoice.template : DEFAULT_INVOICE_TEMPLATE,
		number: invoice.number ?? 'Unnumbered',
		statusLabel: invoice.statusLabel,
		issueDate: invoice.issueDate,
		dueDateLabel: invoice.dueDateLabel,
		currency: invoice.currency,
		taxRateBps: invoice.taxRateBps,
		subtotalCents: invoice.subtotalCents,
		taxCents: invoice.taxCents,
		totalCents: invoice.totalCents,
		balanceLabel: invoice.balanceLabel,
		balanceCents: invoice.balanceCents,
		terms: invoice.terms,
		paymentInstructions: invoice.paymentInstructions,
		notes: invoice.notes,
		issuer: {
			name: issuer.name,
			address: issuer.address,
			contact: issuer.contact,
			taxId: issuer.taxId,
			footerName: issuer.footerName
		},
		client: {
			name: client.name,
			company: client.company,
			address: client.address,
			email: client.email
		},
		items: items.map((item) => ({
			title: item.title,
			description: item.description,
			quantityMilli: item.quantityMilli,
			unitPriceCents: item.unitPriceCents,
			amountCents: item.amountCents
		}))
	};

	const noticeKey = url.searchParams.get('notice');
	const notice =
		noticeKey && Object.hasOwn(NOTICES, noticeKey)
			? NOTICES[noticeKey as keyof typeof NOTICES]
			: null;

	return {
		document,
		notice
	};
};
