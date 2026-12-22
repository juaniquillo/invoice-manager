import { and, eq, like } from 'drizzle-orm';
import {
	DEFAULT_INVOICE_LANGUAGE,
	DEFAULT_INVOICE_TEMPLATE,
	MAX_TOTAL_CENTS,
	calculateTaxCents,
	getInvoiceIssueYear,
	isInvoiceLanguage,
	isInvoiceTemplateId,
	isValidIsoDate,
	nextInvoiceNumber
} from '../invoices';
import { db } from './db/index';
import {
	clients,
	invoiceItems,
	invoices,
	settings,
	type ClientSnapshot,
	type IssuerSnapshot
} from './db/schema';
import {
	DEFAULT_BUSINESS_SETTINGS,
	isBusinessProfileReady,
	type BusinessSettings
} from './settings';

export type IssueInvoiceResult =
	| { status: 'issued'; number: string }
	| { status: 'not-found' }
	| { status: 'already-issued' }
	| { status: 'profile-incomplete' }
	| { status: 'no-items' };

/**
 * Locks a draft by assigning its number, freezing issuer/client snapshots, and
 * setting status to issued. Runs in an immediate SQLite transaction so two
 * simultaneous requests cannot allocate the same number.
 */
export function issueInvoice(invoiceId: number): IssueInvoiceResult {
	return db.transaction(
		(tx) => {
			const invoice = tx.select().from(invoices).where(eq(invoices.id, invoiceId)).get();
			if (!invoice) {
				return { status: 'not-found' };
			}
			if (invoice.status !== 'draft') {
				return { status: 'already-issued' };
			}

			const settingsRow = tx
				.select({
					issuerName: settings.issuerName,
					issuerAddress: settings.issuerAddress,
					issuerContact: settings.issuerContact,
					issuerTaxId: settings.issuerTaxId,
					issuerFooterName: settings.issuerFooterName,
					invoicePrefix: settings.invoicePrefix,
					defaultTemplate: settings.defaultTemplate,
					defaultInvoiceLanguage: settings.defaultInvoiceLanguage
				})
				.from(settings)
				.where(eq(settings.id, 1))
				.get();
			const business: BusinessSettings = settingsRow
				? {
						...settingsRow,
						defaultTemplate: isInvoiceTemplateId(settingsRow.defaultTemplate)
							? settingsRow.defaultTemplate
							: DEFAULT_INVOICE_TEMPLATE,
						defaultInvoiceLanguage: isInvoiceLanguage(settingsRow.defaultInvoiceLanguage)
							? settingsRow.defaultInvoiceLanguage
							: DEFAULT_INVOICE_LANGUAGE
					}
				: { ...DEFAULT_BUSINESS_SETTINGS };
			if (!isBusinessProfileReady(business)) {
				return { status: 'profile-incomplete' };
			}

			const items = tx
				.select({ amountCents: invoiceItems.amountCents })
				.from(invoiceItems)
				.where(eq(invoiceItems.invoiceId, invoiceId))
				.all();
			if (items.length === 0) {
				return { status: 'no-items' };
			}

			let subtotalCents = 0;
			for (const item of items) {
				subtotalCents += item.amountCents;
				if (!Number.isSafeInteger(subtotalCents) || subtotalCents > MAX_TOTAL_CENTS) {
					throw new Error('The draft subtotal is too large to issue.');
				}
			}

			const taxCents = calculateTaxCents(subtotalCents, invoice.taxRateBps);
			if (
				!Number.isSafeInteger(taxCents) ||
				taxCents < 0 ||
				subtotalCents + taxCents > MAX_TOTAL_CENTS
			) {
				throw new Error('The draft total is too large to issue.');
			}
			const totalCents = subtotalCents + taxCents;

			if (!isValidIsoDate(invoice.issueDate)) {
				throw new Error('The draft issue date is invalid.');
			}
			const year = getInvoiceIssueYear(invoice.issueDate);
			const prefix = business.invoicePrefix;
			const existingNumbers = tx
				.select({ number: invoices.number })
				.from(invoices)
				.where(like(invoices.number, `${prefix}-${year}-%`))
				.all();
			const number = nextInvoiceNumber(
				existingNumbers.map((row) => row.number),
				prefix,
				year
			);

			const client = tx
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
				throw new Error('The draft client could not be found.');
			}

			const issuerSnapshot: IssuerSnapshot = {
				name: business.issuerName,
				address: business.issuerAddress,
				contact: business.issuerContact,
				taxId: business.issuerTaxId,
				footerName: business.issuerFooterName
			};
			const clientSnapshot: ClientSnapshot = {
				name: client.name,
				company: client.company,
				address: client.address,
				email: client.email
			};

			const now = new Date();
			const updated = tx
				.update(invoices)
				.set({
					number,
					status: 'issued',
					subtotalCents,
					taxCents,
					totalCents,
					issuerSnapshot,
					clientSnapshot,
					issuedAt: now,
					updatedAt: now
				})
				.where(and(eq(invoices.id, invoiceId), eq(invoices.status, 'draft')))
				.run();

			if (updated.changes !== 1) {
				return { status: 'already-issued' };
			}

			return { status: 'issued', number };
		},
		{ behavior: 'immediate' }
	);
}
