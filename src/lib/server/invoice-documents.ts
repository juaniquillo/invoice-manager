import { asc, eq } from 'drizzle-orm';
import {
	DEFAULT_INVOICE_LANGUAGE,
	DEFAULT_INVOICE_TEMPLATE,
	getInvoiceLabels,
	isInvoiceLanguage,
	isInvoiceTemplateId,
	type InvoiceDocumentClient,
	type InvoiceDocumentData,
	type InvoiceDocumentIssuer,
	type InvoiceDocumentItem
} from '../invoices';
import { db } from './db/index';
import { invoiceItems, type Invoice } from './db/schema';
import type { BusinessSettings } from './settings';

type InvoiceDocumentSource = Pick<
	Invoice,
	| 'template'
	| 'language'
	| 'number'
	| 'statusLabel'
	| 'issueDate'
	| 'dueDateLabel'
	| 'currency'
	| 'taxRateBps'
	| 'subtotalCents'
	| 'taxCents'
	| 'totalCents'
	| 'balanceLabel'
	| 'balanceCents'
	| 'terms'
	| 'paymentInstructions'
	| 'notes'
>;

/** Maps the current business profile to the issuer shape used by invoice documents. */
export function issuerFromBusinessSettings(business: BusinessSettings): InvoiceDocumentIssuer {
	return {
		name: business.issuerName,
		address: business.issuerAddress,
		contact: business.issuerContact,
		taxId: business.issuerTaxId,
		footerName: business.issuerFooterName
	};
}

/** Loads line items in print order with their stored amounts. */
export function getInvoiceDocumentItems(invoiceId: number): InvoiceDocumentItem[] {
	return db
		.select({
			title: invoiceItems.title,
			description: invoiceItems.description,
			quantityMilli: invoiceItems.quantityMilli,
			unitPriceCents: invoiceItems.unitPriceCents,
			amountCents: invoiceItems.amountCents
		})
		.from(invoiceItems)
		.where(eq(invoiceItems.invoiceId, invoiceId))
		.orderBy(asc(invoiceItems.position))
		.all();
}

/**
 * Builds the same document data shape for issued previews and draft previews.
 * Issued previews pass frozen snapshots; draft previews pass live settings and client data.
 */
export function buildInvoiceDocumentData(
	invoice: InvoiceDocumentSource,
	issuer: InvoiceDocumentIssuer,
	client: InvoiceDocumentClient,
	items: InvoiceDocumentItem[]
): InvoiceDocumentData {
	const language = isInvoiceLanguage(invoice.language)
		? invoice.language
		: DEFAULT_INVOICE_LANGUAGE;
	const labels = getInvoiceLabels(language);

	return {
		template: isInvoiceTemplateId(invoice.template) ? invoice.template : DEFAULT_INVOICE_TEMPLATE,
		language,
		number: invoice.number?.trim() || labels.unnumbered,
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
}
