import { eq } from 'drizzle-orm';
import { createDatabase } from '../src/lib/server/db/client';
import {
	clients,
	invoiceItems,
	invoices,
	settings,
	type ClientSnapshot,
	type IssuerSnapshot
} from '../src/lib/server/db/schema';

const INVOICE_NUMBER = 'HDLC-2026-001';

const issuer: IssuerSnapshot = {
	name: '[Your name or business name]',
	address: '[Address]\n[City, PR ZIP]',
	contact: '[email] · [phone]',
	taxId: 'EIN / Tax ID: [_____]',
	footerName: '[Your name or business name]'
};

const client: ClientSnapshot = {
	name: 'Aimee Núñez',
	company: 'Interactive Shore, PSC',
	address: '[Client address]',
	email: '[client email]'
};

const { db, sqlite, databasePath } = createDatabase();

try {
	const existing = await db.query.invoices.findFirst({
		where: eq(invoices.number, INVOICE_NUMBER),
		columns: { id: true }
	});

	if (existing) {
		console.log(`Invoice ${INVOICE_NUMBER} already exists; no changes were made.`);
	} else {
		const referenceDate = new Date('2026-12-09T12:00:00.000Z');

		const result = db.transaction((tx) => {
			tx.insert(settings)
				.values({
					id: 1,
					issuerName: issuer.name,
					issuerAddress: issuer.address,
					issuerContact: issuer.contact,
					issuerTaxId: issuer.taxId,
					issuerFooterName: issuer.footerName,
					invoicePrefix: 'HDLC',
					defaultTemplate: 'classic'
				})
				.run();

			const insertedClient = tx
				.insert(clients)
				.values({
					name: client.name,
					company: client.company,
					address: client.address,
					email: client.email
				})
				.returning({ id: clients.id })
				.get();

			if (!insertedClient) {
				throw new Error('Could not create the sample client.');
			}

			const insertedInvoice = tx
				.insert(invoices)
				.values({
					clientId: insertedClient.id,
					number: INVOICE_NUMBER,
					status: 'issued',
					statusLabel: 'Deposit · 50%',
					template: 'classic',
					issueDate: '2026-12-09',
					dueDateLabel: 'Due on receipt',
					currency: 'USD',
					taxRateBps: 0,
					subtotalCents: 200_000,
					taxCents: 0,
					totalCents: 200_000,
					balanceLabel: 'Balance upon acceptance',
					balanceCents: 200_000,
					terms:
						'50% deposit upon signing. The USD 2,000.00 balance is invoiced upon acceptance. Stabilization (USD 500.00, 30 days / 10 hours) is separate and payable before that window begins. Phase B is on hold and is not included.',
					paymentInstructions:
						'ACH or bank transfer. Banking details are shared separately. Reference: HDLC-2026-001.',
					notes:
						'Thank you for your trust. This invoice covers the Phase A deposit; the balance is invoiced once the completed site is accepted.',
					issuerSnapshot: issuer,
					clientSnapshot: client,
					issuedAt: referenceDate,
					createdAt: referenceDate,
					updatedAt: referenceDate
				})
				.returning({ id: invoices.id })
				.get();

			if (!insertedInvoice) {
				throw new Error('Could not create the sample invoice.');
			}

			tx.insert(invoiceItems)
				.values({
					invoiceId: insertedInvoice.id,
					position: 0,
					title: 'Phase A — WordPress theme setup, validation, and QA',
					description:
						'50% deposit against the Phase A fixed fee: USD 4,000.00 (80 hours × USD 50.00/hour). Includes migration to the provided environment, subject to no major hosting complications.',
					quantityMilli: 1000,
					unitPriceCents: 200_000,
					amountCents: 200_000
				})
				.run();

			return { clientId: insertedClient.id, invoiceId: insertedInvoice.id };
		});

		console.log(`Sample data created in ${databasePath}.`);
		console.log(`Client #${result.clientId}, invoice #${result.invoiceId} (${INVOICE_NUMBER}).`);
	}

	const seeded = await db.query.invoices.findFirst({
		where: eq(invoices.number, INVOICE_NUMBER),
		with: {
			client: true,
			items: true
		}
	});

	if (seeded) {
		console.log(
			`Check: ${seeded.number} · ${seeded.status} · ${seeded.items.length} line item(s) · ${seeded.client.name} · total ${seeded.totalCents} cents.`
		);
	}
} finally {
	sqlite.close();
}
