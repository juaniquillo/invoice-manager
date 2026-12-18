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
	name: '[Su nombre o razón social]',
	address: '[Dirección]\n[Ciudad, PR ZIP]',
	contact: '[correo] · [teléfono]',
	taxId: 'EIN / ID fiscal: [_____]',
	footerName: '[Su nombre o razón social]'
};

const client: ClientSnapshot = {
	name: 'Aimee Núñez',
	company: 'Interactive Shore, PSC',
	address: '[Dirección del cliente]',
	email: '[correo del cliente]'
};

const { db, sqlite, databasePath } = createDatabase();

try {
	const existing = await db.query.invoices.findFirst({
		where: eq(invoices.number, INVOICE_NUMBER),
		columns: { id: true }
	});

	if (existing) {
		console.log(`La factura ${INVOICE_NUMBER} ya existe; no se hicieron cambios.`);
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
				throw new Error('No se pudo crear el cliente de ejemplo.');
			}

			const insertedInvoice = tx
				.insert(invoices)
				.values({
					clientId: insertedClient.id,
					number: INVOICE_NUMBER,
					status: 'issued',
					statusLabel: 'Depósito · 50%',
					template: 'classic',
					issueDate: '2026-12-09',
					dueDateLabel: 'Al recibir',
					currency: 'USD',
					taxRateBps: 0,
					subtotalCents: 200_000,
					taxCents: 0,
					totalCents: 200_000,
					balanceLabel: 'Saldo contra aceptación',
					balanceCents: 200_000,
					terms:
						'Depósito del 50% a la firma. El saldo de USD 2,000.00 se factura contra aceptación. La estabilización (USD 500.00, 30 días / 10 horas) es aparte y se paga antes de comenzar esa ventana. La Fase B está en pausa y no está incluida.',
					paymentInstructions:
						'ACH o transferencia bancaria. Los datos bancarios se comparten por separado. Referencia: HDLC-2026-001.',
					notes:
						'Gracias por la confianza. Esta factura cubre el depósito de la Fase A; el saldo se factura al aceptar el sitio montado.',
					issuerSnapshot: issuer,
					clientSnapshot: client,
					issuedAt: referenceDate,
					createdAt: referenceDate,
					updatedAt: referenceDate
				})
				.returning({ id: invoices.id })
				.get();

			if (!insertedInvoice) {
				throw new Error('No se pudo crear la factura de ejemplo.');
			}

			tx.insert(invoiceItems)
				.values({
					invoiceId: insertedInvoice.id,
					position: 0,
					title: 'Fase A — Montaje, validación y QA del tema WordPress',
					description:
						'Depósito del 50% contra la tarifa fija de la Fase A: USD 4,000.00 (80 horas × USD 50.00/hora). Incluye la migración al ambiente provisto, sujeta a que no haya complicaciones mayores con el hosting.',
					quantityMilli: 1000,
					unitPriceCents: 200_000,
					amountCents: 200_000
				})
				.run();

			return { clientId: insertedClient.id, invoiceId: insertedInvoice.id };
		});

		console.log(`Datos de ejemplo creados en ${databasePath}.`);
		console.log(`Cliente #${result.clientId}, factura #${result.invoiceId} (${INVOICE_NUMBER}).`);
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
			`Verificación: ${seeded.number} · ${seeded.status} · ${seeded.items.length} partida(s) · ${seeded.client.name} · total ${seeded.totalCents} centavos.`
		);
	}
} finally {
	sqlite.close();
}
