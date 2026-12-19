import { and, asc, isNotNull, isNull, like, or, sql, type SQL } from 'drizzle-orm';
import { db } from '../../../lib/server/db/index';
import { clients } from '../../../lib/server/db/schema';
import type { PageServerLoad } from './$types';

const NOTICES = {
	created: 'Client created.',
	updated: 'Client changes saved.',
	archived: 'Client archived.',
	restored: 'Client restored.'
} as const;

type ClientStatusFilter = 'active' | 'archived' | 'all';

function parseStatus(value: string | null): ClientStatusFilter {
	return value === 'archived' || value === 'all' ? value : 'active';
}

export const load: PageServerLoad = ({ url }) => {
	const status = parseStatus(url.searchParams.get('status'));
	const q = (url.searchParams.get('q') ?? '').trim().slice(0, 100);

	const conditions: SQL[] = [];
	if (status === 'active') {
		conditions.push(isNull(clients.archivedAt));
	} else if (status === 'archived') {
		conditions.push(isNotNull(clients.archivedAt));
	}

	if (q) {
		const pattern = `%${q}%`;
		const search = or(
			like(clients.name, pattern),
			like(clients.company, pattern),
			like(clients.email, pattern)
		);
		if (search) {
			conditions.push(search);
		}
	}

	const rows = db
		.select({
			id: clients.id,
			name: clients.name,
			company: clients.company,
			email: clients.email,
			archivedAt: clients.archivedAt
		})
		.from(clients)
		.where(conditions.length > 0 ? and(...conditions) : undefined)
		.orderBy(sql`lower(${clients.name})`, asc(clients.id))
		.all();

	const noticeKey = url.searchParams.get('notice');
	const notice =
		noticeKey && Object.hasOwn(NOTICES, noticeKey)
			? NOTICES[noticeKey as keyof typeof NOTICES]
			: null;

	return {
		clients: rows.map((row) => ({
			id: row.id,
			name: row.name,
			company: row.company,
			email: row.email,
			initial: Array.from(row.name.trim())[0]?.toUpperCase() ?? '?',
			archived: row.archivedAt !== null
		})),
		q,
		status,
		notice
	};
};
