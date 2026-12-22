import { and, asc, eq } from 'drizzle-orm';
import { error, fail, redirect } from '@sveltejs/kit';
import { getInvoiceIssueYear } from '../../../../../lib/invoices';
import { db } from '../../../../../lib/server/db/index';
import { invoiceItems, invoices } from '../../../../../lib/server/db/schema';
import {
	getClientOptions,
	readInvoiceForm,
	toInvoiceFormValues,
	validateInvoiceForm
} from '../../../../../lib/server/invoices';
import { issueInvoice } from '../../../../../lib/server/issuing';
import { getBusinessSettings, isBusinessProfileReady } from '../../../../../lib/server/settings';
import type { Actions, PageServerLoad } from './$types';

const NOTICES = {
	created: {
		text: 'Draft created. It stays unnumbered and editable until you issue it.',
		tone: 'success'
	},
	'profile-required': {
		text: 'Complete your business profile in Settings before issuing invoices.',
		tone: 'warning'
	},
	'no-items': {
		text: 'Add at least one line item before issuing this draft.',
		tone: 'warning'
	},
	'confirm-required': {
		text: 'Confirm issuing before locking the invoice.',
		tone: 'warning'
	},
	duplicated: {
		text: 'Replacement draft created from the voided invoice. Review it, then issue it when ready.',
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
	if (invoice.status !== 'draft') {
		redirect(303, `/admin/invoices/${id}?notice=locked`);
	}

	const items = db
		.select({
			title: invoiceItems.title,
			description: invoiceItems.description,
			quantityMilli: invoiceItems.quantityMilli,
			unitPriceCents: invoiceItems.unitPriceCents
		})
		.from(invoiceItems)
		.where(eq(invoiceItems.invoiceId, id))
		.orderBy(asc(invoiceItems.position))
		.all();

	const clients = getClientOptions(invoice.clientId);
	const currentClient = clients.find((client) => client.id === invoice.clientId);

	const noticeKey = url.searchParams.get('notice');
	const notice =
		noticeKey && Object.hasOwn(NOTICES, noticeKey)
			? NOTICES[noticeKey as keyof typeof NOTICES]
			: null;

	const business = getBusinessSettings();

	return {
		invoice: {
			id: invoice.id,
			clientName: currentClient?.name ?? 'Unknown client'
		},
		values: toInvoiceFormValues(invoice, items),
		clients,
		businessProfileReady: isBusinessProfileReady(business),
		invoicePrefix: business.invoicePrefix,
		issueYear: getInvoiceIssueYear(invoice.issueDate),
		notice
	};
};

export const actions: Actions = {
	save: async ({ params, request }) => {
		const id = parseInvoiceId(params.id);
		const existing = db
			.select({ id: invoices.id, status: invoices.status, clientId: invoices.clientId })
			.from(invoices)
			.where(eq(invoices.id, id))
			.get();
		if (!existing) {
			error(404, 'Invoice not found.');
		}
		if (existing.status !== 'draft') {
			redirect(303, `/admin/invoices/${id}?notice=locked`);
		}

		const clients = getClientOptions(existing.clientId);
		const formData = await request.formData();
		const values = readInvoiceForm(formData);
		const wantsPreview = formData.get('intent') === 'preview';
		const { errors, data } = validateInvoiceForm(
			values,
			new Set(clients.map((client) => client.id))
		);

		if (!data) {
			return fail(400, {
				values,
				errors,
				success: false,
				message: 'Please fix the highlighted fields.'
			});
		}

		const written = db.transaction((tx) => {
			const current = tx
				.select({ status: invoices.status })
				.from(invoices)
				.where(eq(invoices.id, id))
				.get();
			if (!current || current.status !== 'draft') {
				return false;
			}

			tx.update(invoices)
				.set({
					clientId: data.clientId,
					template: data.template,
					language: data.language,
					statusLabel: data.statusLabel,
					issueDate: data.issueDate,
					dueDateLabel: data.dueDateLabel,
					taxRateBps: data.taxRateBps,
					subtotalCents: data.subtotalCents,
					taxCents: data.taxCents,
					totalCents: data.totalCents,
					balanceLabel: data.balanceLabel,
					balanceCents: data.balanceCents,
					terms: data.terms,
					paymentInstructions: data.paymentInstructions,
					notes: data.notes,
					updatedAt: new Date()
				})
				.where(and(eq(invoices.id, id), eq(invoices.status, 'draft')))
				.run();

			tx.delete(invoiceItems).where(eq(invoiceItems.invoiceId, id)).run();
			tx.insert(invoiceItems)
				.values(
					data.items.map((item) => ({
						invoiceId: id,
						...item
					}))
				)
				.run();

			return true;
		});

		if (!written) {
			redirect(303, `/admin/invoices/${id}?notice=locked`);
		}

		if (wantsPreview) {
			redirect(303, `/admin/invoices/${id}/preview`);
		}

		return {
			values,
			errors: {},
			success: true,
			message: 'Draft saved.'
		};
	},

	issue: async ({ params, request }) => {
		const id = parseInvoiceId(params.id);
		const formData = await request.formData();
		if (formData.get('confirmIssue') !== 'yes') {
			redirect(303, `/admin/invoices/${id}/edit?notice=confirm-required`);
		}

		const result = issueInvoice(id);

		if (result.status === 'not-found') {
			error(404, 'Invoice not found.');
		}
		if (result.status === 'already-issued') {
			redirect(303, `/admin/invoices/${id}?notice=locked`);
		}
		if (result.status === 'profile-incomplete') {
			redirect(303, `/admin/invoices/${id}/edit?notice=profile-required`);
		}
		if (result.status === 'no-items') {
			redirect(303, `/admin/invoices/${id}/edit?notice=no-items`);
		}

		redirect(303, `/admin/invoices/${id}?notice=issued`);
	},

	delete: ({ params }) => {
		const id = parseInvoiceId(params.id);

		const result = db.transaction((tx) => {
			const existing = tx
				.select({ status: invoices.status })
				.from(invoices)
				.where(eq(invoices.id, id))
				.get();
			if (!existing) {
				return 'missing' as const;
			}
			if (existing.status !== 'draft') {
				return 'locked' as const;
			}

			tx.delete(invoiceItems).where(eq(invoiceItems.invoiceId, id)).run();
			tx.delete(invoices).where(eq(invoices.id, id)).run();
			return 'deleted' as const;
		});

		if (result === 'missing') {
			error(404, 'Invoice not found.');
		}
		if (result === 'locked') {
			redirect(303, `/admin/invoices/${id}?notice=locked`);
		}

		redirect(303, '/admin/invoices?notice=deleted');
	}
};
