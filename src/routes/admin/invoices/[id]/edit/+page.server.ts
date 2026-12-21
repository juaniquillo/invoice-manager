import { and, asc, eq } from 'drizzle-orm';
import { error, fail, redirect } from '@sveltejs/kit';
import { db } from '../../../../../lib/server/db/index';
import { invoiceItems, invoices } from '../../../../../lib/server/db/schema';
import {
	getClientOptions,
	readInvoiceForm,
	toInvoiceFormValues,
	validateInvoiceForm
} from '../../../../../lib/server/invoices';
import type { Actions, PageServerLoad } from './$types';

const NOTICES = {
	created: 'Draft created. It stays unnumbered and editable until you issue it.'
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

	return {
		invoice: {
			id: invoice.id,
			clientName: currentClient?.name ?? 'Unknown client'
		},
		values: toInvoiceFormValues(invoice, items),
		clients,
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
		const values = readInvoiceForm(await request.formData());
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

		return {
			values,
			errors: {},
			success: true,
			message: 'Draft saved.'
		};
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
