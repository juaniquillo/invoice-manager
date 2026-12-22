import { fail, redirect } from '@sveltejs/kit';
import { db } from '../../../../lib/server/db/index';
import { invoiceItems, invoices } from '../../../../lib/server/db/schema';
import {
	createEmptyInvoiceFormValues,
	getClientOptions,
	readInvoiceForm,
	validateInvoiceForm
} from '../../../../lib/server/invoices';
import { getBusinessSettings } from '../../../../lib/server/settings';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = () => {
	const business = getBusinessSettings();
	return {
		values: createEmptyInvoiceFormValues(business.defaultTemplate, business.defaultInvoiceLanguage),
		clients: getClientOptions()
	};
};

export const actions: Actions = {
	save: async ({ request }) => {
		const formData = await request.formData();
		const clients = getClientOptions();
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

		const now = new Date();

		const invoiceId = db.transaction((tx) => {
			const inserted = tx
				.insert(invoices)
				.values({
					clientId: data.clientId,
					number: null,
					status: 'draft',
					statusLabel: data.statusLabel,
					template: data.template,
					language: data.language,
					issueDate: data.issueDate,
					dueDateLabel: data.dueDateLabel,
					currency: 'USD',
					taxRateBps: data.taxRateBps,
					subtotalCents: data.subtotalCents,
					taxCents: data.taxCents,
					totalCents: data.totalCents,
					balanceLabel: data.balanceLabel,
					balanceCents: data.balanceCents,
					terms: data.terms,
					paymentInstructions: data.paymentInstructions,
					notes: data.notes,
					createdAt: now,
					updatedAt: now
				})
				.returning({ id: invoices.id })
				.get();

			if (!inserted) {
				throw new Error('Could not create the invoice draft.');
			}

			tx.insert(invoiceItems)
				.values(
					data.items.map((item) => ({
						invoiceId: inserted.id,
						...item
					}))
				)
				.run();

			return inserted.id;
		});

		if (wantsPreview) {
			redirect(303, `/admin/invoices/${invoiceId}/preview`);
		}

		redirect(303, `/admin/invoices/${invoiceId}/edit?notice=created`);
	}
};
