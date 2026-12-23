import type { InvoiceDocumentData, InvoiceLanguage, InvoiceTemplateId } from './invoices';

/** Fictional sample used only by the landing-page preview image generator. */
export const SHOWCASE_INVOICE: Omit<InvoiceDocumentData, 'template' | 'language'> = {
	number: 'INV-2026-014',
	statusLabel: 'Deposit · 50%',
	issueDate: '2026-12-09',
	dueDateLabel: 'Due on receipt',
	currency: 'USD',
	taxRateBps: 1150,
	subtotalCents: 475000,
	taxCents: 54625,
	totalCents: 529625,
	balanceLabel: 'Balance on delivery',
	balanceCents: 200000,
	terms: '50% deposit on signing. Work begins once the deposit clears.',
	paymentInstructions: 'ACH or bank transfer. Banking details shared separately.',
	notes: 'Thank you for your business.',
	issuer: {
		name: 'John Doe',
		address: '123 Main Street\nAnytown, PR 00901',
		contact: 'hello@example.com · (555) 555-0100',
		taxId: 'EIN / Tax ID: 00-0000000',
		footerName: 'John Doe'
	},
	client: {
		name: 'Jane Doe',
		company: 'Example Client',
		address: '456 Market Street\nAnytown, PR 00901',
		email: 'billing@example.com'
	},
	items: [
		{
			title: 'Consulting services',
			description: 'Discovery, planning, and implementation support.',
			quantityMilli: 1000,
			unitPriceCents: 400000,
			amountCents: 400000
		},
		{
			title: 'Monthly support plan',
			description: 'Hosting, updates, and support · 3 months',
			quantityMilli: 3000,
			unitPriceCents: 25000,
			amountCents: 75000
		}
	]
};

export function createShowcaseInvoice(
	template: InvoiceTemplateId,
	language: InvoiceLanguage
): InvoiceDocumentData {
	return {
		...SHOWCASE_INVOICE,
		template,
		language
	};
}
