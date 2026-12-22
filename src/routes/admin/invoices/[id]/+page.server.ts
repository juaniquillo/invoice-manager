import { asc, eq } from 'drizzle-orm';
import { error, redirect } from '@sveltejs/kit';
import {
	DEFAULT_INVOICE_LANGUAGE,
	DEFAULT_INVOICE_TEMPLATE,
	INVOICE_LIMITS,
	isInvoiceLanguage,
	isInvoiceTemplateId,
	type InvoiceDocumentData
} from '../../../../lib/invoices';
import { db } from '../../../../lib/server/db/index';
import { invoiceItems, invoices } from '../../../../lib/server/db/schema';
import { duplicateVoidedInvoiceAsDraft, voidInvoice } from '../../../../lib/server/voiding';
import type { Actions, PageServerLoad } from './$types';

const NOTICES = {
	locked: {
		text: 'Issued invoices are locked. You can still preview and download a copy below.',
		tone: 'info'
	},
	issued: {
		text: 'Invoice issued and locked. You can preview and download a copy below.',
		tone: 'success'
	},
	voided: {
		text: 'Invoice voided. Its number is kept for records. Create a replacement draft below.',
		tone: 'warning'
	},
	'already-voided': {
		text: 'This invoice is already voided.',
		tone: 'info'
	},
	'void-first': {
		text: 'Void this invoice before creating a replacement draft.',
		tone: 'warning'
	},
	'reason-too-long': {
		text: `Void reason must be ${INVOICE_LIMITS.voidReason} characters or fewer.`,
		tone: 'warning'
	}
} as const;

function readString(formData: FormData, key: string): string {
	const value = formData.get(key);
	return typeof value === 'string' ? value : '';
}

function singleLine(value: string): string {
	return value.replace(/\s+/g, ' ').trim();
}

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
		language: isInvoiceLanguage(invoice.language) ? invoice.language : DEFAULT_INVOICE_LANGUAGE,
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
		voided: invoice.voidedAt !== null,
		voidReason: invoice.voidReason,
		notice
	};
};

export const actions: Actions = {
	void: async ({ params, request }) => {
		const id = parseInvoiceId(params.id);
		const formData = await request.formData();
		const reason = singleLine(readString(formData, 'voidReason'));

		if (reason.length > INVOICE_LIMITS.voidReason) {
			redirect(303, `/admin/invoices/${id}?notice=reason-too-long`);
		}

		const result = voidInvoice(id, reason);
		if (result.status === 'not-found') {
			error(404, 'Invoice not found.');
		}
		if (result.status === 'draft') {
			redirect(303, `/admin/invoices/${id}/edit`);
		}
		if (result.status === 'already-voided') {
			redirect(303, `/admin/invoices/${id}?notice=already-voided`);
		}

		redirect(303, `/admin/invoices/${id}?notice=voided`);
	},

	duplicate: ({ params }) => {
		const id = parseInvoiceId(params.id);
		const result = duplicateVoidedInvoiceAsDraft(id);

		if (result.status === 'not-found') {
			error(404, 'Invoice not found.');
		}
		if (result.status === 'draft') {
			redirect(303, `/admin/invoices/${id}/edit`);
		}
		if (result.status === 'void-first') {
			redirect(303, `/admin/invoices/${id}?notice=void-first`);
		}

		redirect(303, `/admin/invoices/${result.invoiceId}/edit?notice=duplicated`);
	}
};
