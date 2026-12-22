import { and, asc, eq, isNull } from 'drizzle-orm';
import { db } from './db/index';
import { invoiceItems, invoices } from './db/schema';

export type VoidInvoiceResult =
	| { status: 'voided' }
	| { status: 'not-found' }
	| { status: 'draft' }
	| { status: 'already-voided' };

/**
 * Marks an issued invoice as voided without deleting it or reusing its number.
 * Snapshots, line items, totals, and template remain frozen for records.
 */
export function voidInvoice(invoiceId: number, reason: string): VoidInvoiceResult {
	return db.transaction(
		(tx) => {
			const invoice = tx
				.select({
					id: invoices.id,
					status: invoices.status,
					voidedAt: invoices.voidedAt
				})
				.from(invoices)
				.where(eq(invoices.id, invoiceId))
				.get();

			if (!invoice) return { status: 'not-found' };
			if (invoice.status === 'draft') return { status: 'draft' };
			if (invoice.voidedAt !== null) return { status: 'already-voided' };

			const now = new Date();
			const updated = tx
				.update(invoices)
				.set({ voidedAt: now, voidReason: reason, updatedAt: now })
				.where(
					and(eq(invoices.id, invoiceId), eq(invoices.status, 'issued'), isNull(invoices.voidedAt))
				)
				.run();

			if (updated.changes !== 1) return { status: 'already-voided' };
			return { status: 'voided' };
		},
		{ behavior: 'immediate' }
	);
}

export type DuplicateInvoiceResult =
	| { status: 'created'; invoiceId: number }
	| { status: 'not-found' }
	| { status: 'draft' }
	| { status: 'void-first' };

/**
 * Copies a voided invoice's editable content and line items into a fresh,
 * unnumbered draft. The voided original is left unchanged and keeps its number.
 */
export function duplicateVoidedInvoiceAsDraft(sourceId: number): DuplicateInvoiceResult {
	return db.transaction(
		(tx) => {
			const source = tx.select().from(invoices).where(eq(invoices.id, sourceId)).get();
			if (!source) return { status: 'not-found' };
			if (source.status === 'draft') return { status: 'draft' };
			if (source.voidedAt === null) return { status: 'void-first' };

			const sourceItems = tx
				.select({
					position: invoiceItems.position,
					title: invoiceItems.title,
					description: invoiceItems.description,
					quantityMilli: invoiceItems.quantityMilli,
					unitPriceCents: invoiceItems.unitPriceCents,
					amountCents: invoiceItems.amountCents
				})
				.from(invoiceItems)
				.where(eq(invoiceItems.invoiceId, sourceId))
				.orderBy(asc(invoiceItems.position))
				.all();

			const now = new Date();
			const inserted = tx
				.insert(invoices)
				.values({
					clientId: source.clientId,
					number: null,
					status: 'draft',
					statusLabel: source.statusLabel,
					template: source.template,
					language: source.language,
					issueDate: source.issueDate,
					dueDateLabel: source.dueDateLabel,
					currency: source.currency,
					taxRateBps: source.taxRateBps,
					subtotalCents: source.subtotalCents,
					taxCents: source.taxCents,
					totalCents: source.totalCents,
					balanceLabel: source.balanceLabel,
					balanceCents: source.balanceCents,
					terms: source.terms,
					paymentInstructions: source.paymentInstructions,
					notes: source.notes,
					issuerSnapshot: null,
					clientSnapshot: null,
					issuedAt: null,
					voidedAt: null,
					voidReason: '',
					createdAt: now,
					updatedAt: now
				})
				.returning({ id: invoices.id })
				.get();

			if (!inserted) {
				throw new Error('Could not create the replacement draft.');
			}

			if (sourceItems.length > 0) {
				tx.insert(invoiceItems)
					.values(
						sourceItems.map((item) => ({
							invoiceId: inserted.id,
							...item
						}))
					)
					.run();
			}

			return { status: 'created', invoiceId: inserted.id };
		},
		{ behavior: 'immediate' }
	);
}
