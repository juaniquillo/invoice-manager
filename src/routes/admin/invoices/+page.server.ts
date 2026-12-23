import { and, desc, eq, isNotNull, isNull, like, or, type SQL } from 'drizzle-orm';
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
	const q = (url.searchParams.get('q') ?? '').trim().slice(0, 100);

	const conditions: SQL[] = [];
	if (status === 'draft') {
		conditions.push(eq(invoices.status, 'draft'));
	} else if (status === 'issued') {
		conditions.push(eq(invoices.status, 'issued'), isNull(invoices.voidedAt));
	} else if (status === 'voided') {
		conditions.push(eq(invoices.status, 'issued'), isNotNull(invoices.voidedAt));
	}

	if (q) {
		const pattern = `%${q}%`;
		const search = or(
			like(invoices.number, pattern),
			like(invoices.statusLabel, pattern),
			like(clients.name, pattern),
			like(clients.company, pattern)
		);
		if (search) {
			conditions.push(search);
		}
	}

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
		.where(conditions.length > 0 ? and(...conditions) : undefined)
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
		q,
		status,
		notice
	};
};
