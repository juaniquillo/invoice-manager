import { and, desc, eq, isNotNull, isNull } from 'drizzle-orm';
import { formatIsoDate, formatMoney } from '../../../lib/invoices';
import { db } from '../../../lib/server/db/index';
import { clients, invoices } from '../../../lib/server/db/schema';
import type { PageServerLoad } from './$types';

const NOTICES = {
	deleted: 'Draft deleted.',
	locked: 'Issued invoices are locked and cannot be edited.'
} as const;

type InvoiceStatusFilter = 'all' | 'draft' | 'issued' | 'voided';

function parseStatus(value: string | null): InvoiceStatusFilter {
	return value === 'draft' || value === 'issued' || value === 'voided' ? value : 'all';
}

export const load: PageServerLoad = ({ url }) => {
	const status = parseStatus(url.searchParams.get('status'));

	const filter =
		status === 'draft'
			? eq(invoices.status, 'draft')
			: status === 'issued'
				? and(eq(invoices.status, 'issued'), isNull(invoices.voidedAt))
				: status === 'voided'
					? and(eq(invoices.status, 'issued'), isNotNull(invoices.voidedAt))
					: undefined;

	const rows = db
		.select({
			id: invoices.id,
			number: invoices.number,
			status: invoices.status,
			voidedAt: invoices.voidedAt,
			statusLabel: invoices.statusLabel,
			issueDate: invoices.issueDate,
			totalCents: invoices.totalCents,
			currency: invoices.currency,
			clientName: clients.name,
			clientCompany: clients.company
		})
		.from(invoices)
		.innerJoin(clients, eq(invoices.clientId, clients.id))
		.where(filter)
		.orderBy(desc(invoices.updatedAt), desc(invoices.id))
		.all();

	const noticeKey = url.searchParams.get('notice');
	const notice =
		noticeKey && Object.hasOwn(NOTICES, noticeKey)
			? NOTICES[noticeKey as keyof typeof NOTICES]
			: null;

	return {
		invoices: rows.map((row) => ({
			id: row.id,
			number: row.number,
			state: row.status === 'draft' ? 'draft' : row.voidedAt !== null ? 'voided' : 'issued',
			statusLabel: row.statusLabel,
			issueDate: row.issueDate,
			issueDateLabel: formatIsoDate(row.issueDate),
			totalFormatted: formatMoney(row.totalCents, row.currency),
			clientName: row.clientName,
			clientCompany: row.clientCompany
		})),
		status,
		notice
	};
};
