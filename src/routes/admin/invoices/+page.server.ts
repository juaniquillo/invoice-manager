import { desc, eq } from 'drizzle-orm';
import { formatIsoDate, formatMoney } from '../../../lib/invoices';
import { db } from '../../../lib/server/db/index';
import { clients, invoices } from '../../../lib/server/db/schema';
import type { PageServerLoad } from './$types';

const NOTICES = {
	deleted: 'Draft deleted.',
	locked: 'Issued invoices are locked and cannot be edited.'
} as const;

type InvoiceStatusFilter = 'all' | 'draft' | 'issued';

function parseStatus(value: string | null): InvoiceStatusFilter {
	return value === 'draft' || value === 'issued' ? value : 'all';
}

export const load: PageServerLoad = ({ url }) => {
	const status = parseStatus(url.searchParams.get('status'));

	const rows = db
		.select({
			id: invoices.id,
			number: invoices.number,
			status: invoices.status,
			statusLabel: invoices.statusLabel,
			issueDate: invoices.issueDate,
			totalCents: invoices.totalCents,
			currency: invoices.currency,
			clientName: clients.name,
			clientCompany: clients.company
		})
		.from(invoices)
		.innerJoin(clients, eq(invoices.clientId, clients.id))
		.where(status === 'all' ? undefined : eq(invoices.status, status))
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
			status: row.status,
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
