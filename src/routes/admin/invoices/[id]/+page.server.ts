import { eq } from 'drizzle-orm';
import { error, redirect } from '@sveltejs/kit';
import { INVOICE_LIMITS } from '../../../../lib/invoices';
import { db } from '../../../../lib/server/db/index';
import { invoices } from '../../../../lib/server/db/schema';
import {
	buildInvoiceDocumentData,
	getInvoiceDocumentItems
} from '../../../../lib/server/invoice-documents';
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

	const document = buildInvoiceDocumentData(invoice, issuer, client, getInvoiceDocumentItems(id));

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
