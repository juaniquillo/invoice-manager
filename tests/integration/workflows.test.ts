import assert from 'node:assert/strict';
import { test } from 'node:test';
import Database from 'better-sqlite3';
import {
	adminSettingsEntries,
	formEntries,
	hasCurrentNav,
	httpRequest,
	login,
	withTestApp
} from './helpers';

function isChecked(html: string, name: string, value: string): boolean {
	const inputs = [...html.matchAll(/<input\b[^>]*>/g)].map((match) => match[0]);
	const input = inputs.find(
		(tag) =>
			tag.includes('type="radio"') &&
			tag.includes(`name="${name}"`) &&
			tag.includes(`value="${value}"`)
	);
	return Boolean(input && /\bchecked\b/.test(input));
}

function backLinkPath(html: string, pageUrl: string): string | null {
	const tag = html.match(/<a\b[^>]*class="back-link[^"]*"[^>]*>/)?.[0];
	const href = tag?.match(/href="([^"]*)"/)?.[1];
	return href ? new URL(href, pageUrl).pathname : null;
}

type DatabaseConnection = InstanceType<typeof Database>;

function invoiceRow(db: DatabaseConnection, id: number) {
	return db.prepare('select * from invoices where id = ?').get(id) as
		Record<string, unknown> | undefined;
}

function itemRows(db: DatabaseConnection, invoiceId: number) {
	return db
		.prepare('select * from invoice_items where invoice_id = ? order by position')
		.all(invoiceId) as Array<Record<string, unknown>>;
}

function settingsRow(db: DatabaseConnection) {
	return db.prepare('select * from settings where id = 1').get() as Record<string, unknown>;
}

async function postSettings(
	baseUrl: string,
	cookie: string,
	defaultTemplate = 'classic',
	overrides: Record<string, string> = {}
) {
	return httpRequest(baseUrl, '/admin/settings', {
		method: 'POST',
		cookie,
		form: formEntries(adminSettingsEntries(defaultTemplate, overrides))
	});
}

interface DraftOptions {
	clientId?: string;
	template?: string | null;
	issueDate?: string;
	taxMode?: 'none' | 'tax';
	taxRate?: string;
	price?: string;
	title?: string;
	balanceAmount?: string;
	taxLabel?: string;
	language?: string;
	preview?: boolean;
}

async function createDraft(baseUrl: string, cookie: string, options: DraftOptions = {}) {
	const {
		clientId = '1',
		template = 'classic',
		issueDate = '2026-12-21',
		taxMode = 'none',
		taxRate = '',
		price = '50.00',
		title = 'Consulting',
		balanceAmount,
		taxLabel = 'Draft',
		language,
		preview = false
	} = options;
	const items: Array<[string, string]> = [
		['clientId', clientId],
		['statusLabel', taxLabel],
		['issueDate', issueDate],
		['dueDateLabel', 'Due on receipt'],
		['taxMode', taxMode],
		['taxRate', taxRate],
		['terms', 'Draft terms'],
		['paymentInstructions', 'Draft payment'],
		['notes', 'Draft notes'],
		['itemTitle', title],
		['itemDescription', 'Line item detail'],
		['itemQuantity', '1'],
		['itemUnitPrice', price]
	];
	if (template !== null) items.splice(1, 0, ['template', template]);
	if (language !== undefined) items.push(['language', language]);
	if (preview) items.push(['intent', 'preview']);
	if (balanceAmount) {
		items.push(
			['balanceEnabled', 'on'],
			['balanceLabel', 'Balance reminder'],
			['balanceAmount', balanceAmount]
		);
	}
	return httpRequest(baseUrl, '/admin/invoices/new?/save', {
		method: 'POST',
		cookie,
		form: formEntries(items)
	});
}

async function saveDraft(baseUrl: string, cookie: string, id: number, options: DraftOptions = {}) {
	const {
		template = 'classic',
		language,
		price = '50.00',
		title = 'Consulting',
		preview = false
	} = options;
	const items: Array<[string, string]> = [
		['clientId', '1'],
		['template', template ?? 'classic'],
		['statusLabel', 'Draft'],
		['issueDate', '2026-12-21'],
		['dueDateLabel', 'Due on receipt'],
		['taxMode', 'none'],
		['taxRate', ''],
		['terms', 'Draft terms'],
		['paymentInstructions', 'Draft payment'],
		['notes', 'Draft notes'],
		['itemTitle', title],
		['itemDescription', 'Line item detail'],
		['itemQuantity', '1'],
		['itemUnitPrice', price]
	];
	if (language !== undefined) items.push(['language', language]);
	if (preview) items.push(['intent', 'preview']);
	return httpRequest(baseUrl, `/admin/invoices/${id}/edit?/save`, {
		method: 'POST',
		cookie,
		form: formEntries(items)
	});
}

async function issueDraft(baseUrl: string, cookie: string, id: number, confirmed = true) {
	return httpRequest(baseUrl, `/admin/invoices/${id}/edit?/issue`, {
		method: 'POST',
		cookie,
		form: formEntries(confirmed ? [['confirmIssue', 'yes']] : [])
	});
}

test('client management: validation, search, archive, and restore', async () => {
	await withTestApp(async ({ baseUrl, databasePath }) => {
		const { cookie } = await login(baseUrl);

		let response = await httpRequest(baseUrl, '/admin/clients', { cookie });
		assert.equal(response.status, 200);
		assert.match(response.text, /Aimee Núñez/);
		assert.match(response.text, /Interactive Shore, PSC/);
		assert.ok(hasCurrentNav(response.text, `${baseUrl}/admin/clients`, '/admin/clients'));

		response = await httpRequest(baseUrl, '/admin/clients?q=shore', { cookie });
		assert.equal(response.status, 200);
		assert.match(response.text, /Aimee Núñez/);

		response = await httpRequest(baseUrl, '/admin/clients?q=zzz', { cookie });
		assert.equal(response.status, 200);
		assert.match(response.text, /No clients match/);

		response = await httpRequest(baseUrl, '/admin/clients/new?/save', {
			method: 'POST',
			cookie,
			form: formEntries([
				['name', '   '],
				['company', 'Northwind Labs'],
				['email', 'not-an-email'],
				['address', 'x'.repeat(301)]
			])
		});
		assert.equal(response.status, 400);
		assert.match(response.text, /Enter a client name\./);
		assert.match(response.text, /Enter a valid email address\./);
		assert.match(response.text, /Address must be 300 characters or fewer\./);
		assert.match(response.text, /value="Northwind Labs"/);

		response = await httpRequest(baseUrl, '/admin/clients/new?/save', {
			method: 'POST',
			cookie,
			form: formEntries([
				['name', '  Bob   Stone  '],
				['company', '  Northwind   Studio  '],
				['email', '  bob@northwind.test  '],
				['address', '45 Harbor Ave\r\nMayagüez, PR 00680']
			])
		});
		assert.equal(response.status, 303);
		assert.equal(response.location, '/admin/clients?notice=created');

		response = await httpRequest(baseUrl, '/admin/clients?notice=created', { cookie });
		assert.equal(response.status, 200);
		assert.match(response.text, /Client created\./);
		assert.match(response.text, /Bob Stone/);
		assert.match(response.text, /2 clients/);

		response = await httpRequest(baseUrl, '/admin/clients/2/edit', { cookie });
		assert.equal(response.status, 200);
		assert.match(response.text, /value="Bob Stone"/);

		response = await httpRequest(baseUrl, '/admin/clients/2/edit?/save', {
			method: 'POST',
			cookie,
			form: formEntries([
				['name', ''],
				['company', 'Northwind Studio'],
				['email', 'not-an-email'],
				['address', '']
			])
		});
		assert.equal(response.status, 400);
		assert.match(response.text, /Enter a client name\./);

		response = await httpRequest(baseUrl, '/admin/clients/2/edit?/save', {
			method: 'POST',
			cookie,
			form: formEntries([
				['name', 'Bob Stone'],
				['company', 'Northwind Studio'],
				['email', 'bob@northwind.test'],
				['address', '45 Harbor Ave\nMayagüez, PR 00680']
			])
		});
		assert.equal(response.status, 303);
		assert.equal(response.location, '/admin/clients?notice=updated');

		response = await httpRequest(baseUrl, '/admin/clients/2/edit?/archive', {
			method: 'POST',
			cookie,
			form: formEntries([])
		});
		assert.equal(response.status, 303);
		assert.equal(response.location, '/admin/clients?status=archived&notice=archived');

		response = await httpRequest(baseUrl, '/admin/clients?status=archived', { cookie });
		assert.equal(response.status, 200);
		assert.match(response.text, /Bob Stone/);
		assert.match(response.text, /Archived/);

		response = await httpRequest(baseUrl, '/admin/clients', { cookie });
		assert.equal(response.status, 200);
		assert.doesNotMatch(response.text, /Bob Stone/);
		assert.match(response.text, /1 client/);

		response = await httpRequest(baseUrl, '/admin/clients/2/edit?/restore', {
			method: 'POST',
			cookie,
			form: formEntries([])
		});
		assert.equal(response.status, 303);
		assert.equal(response.location, '/admin/clients?notice=restored');

		response = await httpRequest(baseUrl, '/admin/clients', { cookie });
		assert.equal(response.status, 200);
		assert.match(response.text, /2 clients/);
		assert.match(response.text, /Bob Stone/);

		response = await httpRequest(baseUrl, '/admin/clients/999/edit', { cookie });
		assert.equal(response.status, 404);
		response = await httpRequest(baseUrl, '/admin/clients/abc/edit', { cookie });
		assert.equal(response.status, 404);

		const db = new Database(databasePath, { readonly: true });
		try {
			const bob = db
				.prepare('select name, company, address, archived_at from clients where id = 2')
				.get() as {
				name: string;
				company: string;
				address: string;
				archived_at: number | null;
			};
			assert.equal(bob.name, 'Bob Stone');
			assert.equal(bob.company, 'Northwind Studio');
			assert.equal(bob.address, '45 Harbor Ave\nMayagüez, PR 00680');
			assert.equal(bob.archived_at, null);
		} finally {
			db.close();
		}
	});
});

test('draft editor: validation, calculations, template picker, saving, and deletion', async () => {
	await withTestApp(async ({ baseUrl, databasePath }) => {
		const { cookie } = await login(baseUrl);
		const db = new Database(databasePath, { readonly: true });

		try {
			let response = await httpRequest(baseUrl, '/admin/settings', { cookie });
			assert.equal(response.status, 200);
			assert.match(response.text, /Default invoice template/);
			assert.equal(isChecked(response.text, 'defaultTemplate', 'classic'), true);
			for (const preview of ['classic', 'minimal', 'editorial', 'studio', 'ledger']) {
				assert.match(response.text, new RegExp(`preview-${preview}`));
			}

			response = await postSettings(baseUrl, cookie, 'minimal');
			assert.equal(response.status, 200);
			assert.match(response.text, /Settings saved\./);
			assert.equal(settingsRow(db).default_template, 'minimal');
			assert.equal(isChecked(response.text, 'defaultTemplate', 'minimal'), true);

			response = await postSettings(baseUrl, cookie, 'neon');
			assert.equal(response.status, 400);
			assert.match(response.text, /Choose a valid invoice template\./);
			assert.equal(settingsRow(db).default_template, 'minimal');

			response = await httpRequest(baseUrl, '/admin/invoices/new', { cookie });
			assert.equal(response.status, 200);
			assert.equal(isChecked(response.text, 'template', 'minimal'), true);
			assert.match(response.text, /You can switch templates until this invoice is issued\./);
			assert.equal(backLinkPath(response.text, `${baseUrl}/admin/invoices/new`), '/admin/invoices');
			assert.match(response.text, /class="cancel-link[^"]*"[^>]*>Cancel</);

			response = await createDraft(baseUrl, cookie, { template: null });
			assert.equal(response.status, 400);
			assert.match(response.text, /Choose a valid invoice template\./);
			assert.equal(invoiceRow(db, 2), undefined);

			response = await createDraft(baseUrl, cookie, {
				template: 'editorial',
				title: 'Design sprint',
				price: '1000.00',
				taxMode: 'tax',
				taxRate: '11.5'
			});
			assert.equal(response.status, 303);
			assert.equal(response.location, '/admin/invoices/2/edit?notice=created');

			let draft = invoiceRow(db, 2)!;
			assert.equal(draft.template, 'editorial');
			assert.equal(draft.status, 'draft');
			assert.equal(draft.number, null);
			assert.equal(draft.tax_rate_bps, 1150);
			assert.equal(draft.subtotal_cents, 100000);
			assert.equal(draft.tax_cents, 11500);
			assert.equal(draft.total_cents, 111500);

			response = await httpRequest(baseUrl, '/admin/invoices/2/edit', { cookie });
			assert.equal(response.status, 200);
			assert.equal(isChecked(response.text, 'template', 'editorial'), true);
			assert.match(response.text, /value="Design sprint"/);
			assert.match(response.text, /USD 1,000\.00/);
			assert.match(response.text, /action="\?\/issue"/);
			assert.match(response.text, /JQ-2026-###/);
			assert.equal(
				backLinkPath(response.text, `${baseUrl}/admin/invoices/2/edit`),
				'/admin/invoices'
			);
			assert.match(response.text, /class="cancel-link[^"]*"[^>]*>Cancel</);

			response = await saveDraft(baseUrl, cookie, 2, { template: 'studio' });
			assert.equal(response.status, 200);
			assert.match(response.text, /Draft saved\./);
			draft = invoiceRow(db, 2)!;
			assert.equal(draft.template, 'studio');
			assert.equal(draft.status, 'draft');
			assert.equal(draft.number, null);

			response = await saveDraft(baseUrl, cookie, 2, { template: 'bogus' });
			assert.equal(response.status, 400);
			assert.match(response.text, /Choose a valid invoice template\./);
			assert.equal(invoiceRow(db, 2)!.template, 'studio');

			response = await saveDraft(baseUrl, cookie, 2, { template: 'studio', price: '10.01' });
			assert.equal(response.status, 200);
			assert.equal(invoiceRow(db, 2)!.subtotal_cents, 1001);

			response = await createDraft(baseUrl, cookie, { template: 'classic' });
			assert.equal(response.status, 303);
			assert.equal(response.location, '/admin/invoices/3/edit?notice=created');

			response = await httpRequest(baseUrl, '/admin/invoices/3/edit?/save', {
				method: 'POST',
				cookie,
				form: formEntries([
					['clientId', '1'],
					['template', 'classic'],
					['issueDate', '2026-12-21'],
					['dueDateLabel', 'Due on receipt'],
					['taxMode', 'tax'],
					['taxRate', '100.01'],
					['itemTitle', 'Item'],
					['itemDescription', ''],
					['itemQuantity', '1'],
					['itemUnitPrice', '10.00']
				])
			});
			assert.equal(response.status, 400);
			assert.match(response.text, /Enter a tax rate from 0\.01 to 100/);

			response = await httpRequest(baseUrl, '/admin/invoices/3/edit?/save', {
				method: 'POST',
				cookie,
				form: formEntries([
					['clientId', '1'],
					['template', 'classic'],
					['issueDate', '2026-12-21'],
					['dueDateLabel', 'Due on receipt'],
					['taxMode', 'none'],
					['balanceEnabled', 'on'],
					['balanceLabel', 'Too much'],
					['balanceAmount', '100.01'],
					['itemTitle', 'Item'],
					['itemDescription', ''],
					['itemQuantity', '1'],
					['itemUnitPrice', '100.00']
				])
			});
			assert.equal(response.status, 400);
			assert.match(response.text, /Balance cannot exceed the invoice total \(USD 100\.00\)\./);

			response = await httpRequest(baseUrl, '/admin/invoices/3/edit?/save', {
				method: 'POST',
				cookie,
				form: formEntries([
					['clientId', '1'],
					['template', 'classic'],
					['issueDate', '2026-12-21'],
					['dueDateLabel', 'Due on receipt'],
					['taxMode', 'none']
				])
			});
			assert.equal(response.status, 400);
			assert.match(response.text, /Add at least one line item\./);

			response = await httpRequest(baseUrl, '/admin/invoices/3/edit?/save', {
				method: 'POST',
				cookie,
				form: formEntries([
					['clientId', '1'],
					['template', 'classic'],
					['issueDate', '2026-12-21'],
					['dueDateLabel', 'Due on receipt'],
					['taxMode', 'none'],
					['itemTitle', 'Too large'],
					['itemDescription', ''],
					['itemQuantity', '1000000'],
					['itemUnitPrice', '999999.99']
				])
			});
			assert.equal(response.status, 400);
			assert.match(response.text, /Quantity × unit price is too large\./);

			response = await httpRequest(baseUrl, '/admin/invoices/3/edit?/delete', {
				method: 'POST',
				cookie,
				form: formEntries([])
			});
			assert.equal(response.status, 303);
			assert.equal(response.location, '/admin/invoices?notice=deleted');
			assert.equal(invoiceRow(db, 3), undefined);
			assert.equal(itemRows(db, 3).length, 0);

			response = await httpRequest(baseUrl, '/admin/invoices/3/edit', { cookie });
			assert.equal(response.status, 404);
			response = await httpRequest(baseUrl, '/admin/invoices/abc/edit', { cookie });
			assert.equal(response.status, 404);
		} finally {
			db.close();
		}
	});
});

test('draft preview: save before previewing, watermark, live details, and access rules', async () => {
	await withTestApp(async ({ baseUrl, databasePath }) => {
		const { cookie } = await login(baseUrl);
		const db = new Database(databasePath, { readonly: true });

		try {
			let response = await postSettings(baseUrl, cookie, 'classic', {
				defaultInvoiceLanguage: 'es'
			});
			assert.equal(response.status, 200);

			response = await httpRequest(baseUrl, '/admin/invoices/new', { cookie });
			assert.equal(response.status, 200);
			assert.match(response.text, /name="intent"/);
			assert.match(response.text, /value="preview"/);
			assert.match(response.text, /Save (?:&amp;|&) preview/);

			response = await createDraft(baseUrl, cookie, {
				template: null,
				preview: true
			});
			assert.equal(response.status, 400);
			assert.match(response.text, /Choose a valid invoice template\./);
			assert.equal(invoiceRow(db, 2), undefined);

			response = await createDraft(baseUrl, cookie, {
				template: 'editorial',
				language: 'es',
				preview: true,
				title: 'Design sprint',
				price: '1000.00',
				taxMode: 'tax',
				taxRate: '11.5'
			});
			assert.equal(response.status, 303);
			assert.equal(response.location, '/admin/invoices/2/preview');

			let draft = invoiceRow(db, 2)!;
			assert.equal(draft.status, 'draft');
			assert.equal(draft.number, null);
			assert.equal(draft.template, 'editorial');
			assert.equal(draft.language, 'es');
			assert.equal(draft.issuer_snapshot, null);
			assert.equal(draft.client_snapshot, null);
			assert.equal(draft.total_cents, 111500);

			response = await httpRequest(baseUrl, '/admin/invoices/2/preview', { cookie });
			assert.equal(response.status, 200);
			assert.match(response.text, /Draft preview/);
			assert.match(response.text, /Download draft PDF/);
			assert.match(
				response.text,
				/<a[^>]*class="edit-button[^"]*"[^>]*href="[^"]*\/admin\/invoices\/2\/edit"/
			);
			assert.match(
				response.text,
				/<a[^>]*class="back-link[^"]*"[^>]*href="[^"]*\/admin\/invoices"/
			);
			assert.match(response.text, /class="void-overlay[^"]*\bdraft\b/);
			assert.match(response.text, />BORRADOR</);
			assert.doesNotMatch(response.text, />DRAFT</);
			assert.match(response.text, /data-template="editorial"/);
			assert.doesNotMatch(response.text, /Void this invoice/);
			assert.doesNotMatch(response.text, /Create replacement draft/);
			assert.doesNotMatch(response.text, /Review and issue invoice/);
			for (const text of [
				'Factura',
				'Documento de facturación',
				'Número de factura',
				'Sin número',
				'Facturar a',
				'Descripción',
				'Total a pagar',
				'21 de diciembre de 2026',
				'Design sprint',
				'USD 1,115.00'
			]) {
				assert.ok(response.text.includes(text), `Missing draft preview text: ${text}`);
			}

			response = await httpRequest(baseUrl, '/admin/invoices/2/edit', { cookie });
			assert.equal(response.status, 200);
			assert.match(response.text, /name="intent"/);
			assert.match(response.text, /value="preview"/);
			assert.match(response.text, /Save (?:&amp;|&) preview/);

			response = await saveDraft(baseUrl, cookie, 2, {
				template: 'bogus',
				preview: true
			});
			assert.equal(response.status, 400);
			assert.match(response.text, /Choose a valid invoice template\./);
			assert.equal(invoiceRow(db, 2)!.template, 'editorial');

			response = await saveDraft(baseUrl, cookie, 2, {
				template: 'ledger',
				language: 'en',
				preview: true,
				title: 'Updated item',
				price: '200.00'
			});
			assert.equal(response.status, 303);
			assert.equal(response.location, '/admin/invoices/2/preview');
			draft = invoiceRow(db, 2)!;
			assert.equal(draft.template, 'ledger');
			assert.equal(draft.language, 'en');
			assert.equal(draft.subtotal_cents, 20000);
			assert.equal(draft.status, 'draft');
			assert.equal(draft.number, null);

			response = await httpRequest(baseUrl, '/admin/clients/1/edit?/save', {
				method: 'POST',
				cookie,
				form: formEntries([
					['name', 'Live Client'],
					['company', 'Live Company'],
					['email', 'live@example.test'],
					['address', '99 Live Street']
				])
			});
			assert.equal(response.status, 303);
			response = await postSettings(baseUrl, cookie, 'classic', {
				issuerName: 'Live Studio',
				issuerFooterName: 'Live Studio'
			});
			assert.equal(response.status, 200);

			response = await httpRequest(baseUrl, '/admin/invoices/2/preview', { cookie });
			assert.equal(response.status, 200);
			assert.match(response.text, /data-template="ledger"/);
			assert.match(response.text, /class="void-overlay[^"]*\bdraft\b/);
			assert.match(response.text, />DRAFT</);
			assert.doesNotMatch(response.text, />BORRADOR</);
			for (const text of [
				'Unnumbered',
				'Updated item',
				'Live Studio',
				'Live Client',
				'USD 200.00'
			]) {
				assert.ok(response.text.includes(text), `Missing live draft preview text: ${text}`);
			}

			response = await httpRequest(baseUrl, '/admin/invoices/999/preview', { cookie });
			assert.equal(response.status, 404);
			response = await httpRequest(baseUrl, '/admin/invoices/abc/preview', { cookie });
			assert.equal(response.status, 404);

			response = await issueDraft(baseUrl, cookie, 2, true);
			assert.equal(response.status, 303);
			assert.equal(response.location, '/admin/invoices/2?notice=issued');

			response = await httpRequest(baseUrl, '/admin/invoices/2/preview', { cookie });
			assert.equal(response.status, 303);
			assert.equal(response.location, '/admin/invoices/2');
		} finally {
			db.close();
		}
	});
});

test('invoice list: search by number, client, company, and status label with filter-preserving links', async () => {
	await withTestApp(async ({ baseUrl }) => {
		const { cookie } = await login(baseUrl);

		let response = await createDraft(baseUrl, cookie, {
			title: 'Searchable draft',
			taxLabel: 'Negotiating · 25%'
		});
		assert.equal(response.status, 303);

		response = await httpRequest(baseUrl, '/admin/invoices', { cookie });
		assert.equal(response.status, 200);
		assert.match(response.text, /2 invoices/);
		assert.match(response.text, /id="invoice-search"/);
		assert.match(response.text, /placeholder="Number, client, company, or status label"/);

		response = await httpRequest(baseUrl, '/admin/invoices?q=HDLC', { cookie });
		assert.equal(response.status, 200);
		assert.match(response.text, /Search results/);
		assert.match(response.text, /1 invoice/);
		assert.match(response.text, /HDLC-2026-001/);
		assert.doesNotMatch(response.text, /Negotiating · 25%/);

		response = await httpRequest(baseUrl, '/admin/invoices?q=negotiating', { cookie });
		assert.equal(response.status, 200);
		assert.match(response.text, /1 invoice/);
		assert.match(response.text, /Negotiating · 25%/);
		assert.doesNotMatch(response.text, /HDLC-2026-001/);

		response = await httpRequest(baseUrl, '/admin/invoices?q=aimee', { cookie });
		assert.equal(response.status, 200);
		assert.match(response.text, /2 invoices/);

		response = await httpRequest(baseUrl, '/admin/invoices?q=interactive%20shore', { cookie });
		assert.equal(response.status, 200);
		assert.match(response.text, /2 invoices/);

		response = await httpRequest(baseUrl, '/admin/invoices?q=Deposit', { cookie });
		assert.equal(response.status, 200);
		assert.match(response.text, /1 invoice/);
		assert.match(response.text, /HDLC-2026-001/);
		assert.doesNotMatch(response.text, /Negotiating · 25%/);

		response = await httpRequest(baseUrl, '/admin/invoices?status=draft&q=shore', { cookie });
		assert.equal(response.status, 200);
		assert.match(response.text, /Search results/);
		assert.match(response.text, /1 invoice/);
		assert.match(response.text, /Negotiating · 25%/);
		assert.doesNotMatch(response.text, /HDLC-2026-001/);
		assert.match(
			response.text,
			/<input[^>]*name="status"[^>]*value="draft"|<input[^>]*value="draft"[^>]*name="status"/
		);
		assert.match(response.text, /href="[^"]*(?:q=shore[^"]*status=draft|status=draft[^"]*q=shore)/);

		const clearHref = response.text.match(/<a class="clear-link[^"]*"[^>]*href="([^"]*)"/)?.[1];
		assert.ok(clearHref, 'Expected a toolbar clear link.');
		const clearUrl = new URL(clearHref, `${baseUrl}/admin/invoices?status=draft&q=shore`);
		assert.equal(clearUrl.pathname, '/admin/invoices');
		assert.equal(clearUrl.search, '?status=draft');

		response = await httpRequest(baseUrl, '/admin/invoices?status=draft&q=zzzz', { cookie });
		assert.equal(response.status, 200);
		assert.match(response.text, /No invoices match “zzzz”\./);
		assert.match(response.text, /0 invoices/);
		assert.match(response.text, /Clear search/);

		const emptyClearHref = response.text.match(
			/<a class="secondary-link[^"]*"[^>]*href="([^"]*)"[^>]*>\s*Clear search\s*<\/a>/
		)?.[1];
		assert.ok(emptyClearHref, 'Expected a clear search link in the empty state.');
		const emptyClearUrl = new URL(emptyClearHref, `${baseUrl}/admin/invoices?status=draft&q=zzzz`);
		assert.equal(emptyClearUrl.pathname, '/admin/invoices');
		assert.equal(emptyClearUrl.search, '?status=draft');

		response = await httpRequest(baseUrl, '/admin/invoices?status=voided', { cookie });
		assert.equal(response.status, 200);
		assert.match(response.text, /No voided invoices\./);
	});
});

test('issuing: profile gate, snapshot freezing, preview, and lock enforcement', async () => {
	await withTestApp(async ({ baseUrl, databasePath }) => {
		const { cookie } = await login(baseUrl);
		const db = new Database(databasePath, { readonly: true });

		try {
			const richEntries = formEntries([
				['clientId', '1'],
				['template', 'studio'],
				['statusLabel', 'Deposit · 50%'],
				['issueDate', '2026-12-21'],
				['dueDateLabel', 'Due in 30 days'],
				['taxMode', 'tax'],
				['taxRate', '11.5'],
				['terms', '50% deposit on signing.\nSecond line.'],
				['paymentInstructions', 'ACH or bank transfer.'],
				['notes', 'Thank you for your business.'],
				['balanceEnabled', 'on'],
				['balanceLabel', 'Balance on delivery'],
				['balanceAmount', '1,000.00'],
				['itemTitle', 'Design sprint'],
				['itemDescription', 'Discovery and wireframes\nTwo workshops'],
				['itemQuantity', '1.5'],
				['itemUnitPrice', '1,000.00'],
				['itemTitle', 'Hosting'],
				['itemDescription', ''],
				['itemQuantity', '12'],
				['itemUnitPrice', '25.50']
			]);
			let response = await httpRequest(baseUrl, '/admin/invoices/new?/save', {
				method: 'POST',
				cookie,
				form: richEntries
			});
			assert.equal(response.status, 303);
			assert.equal(response.location, '/admin/invoices/2/edit?notice=created');

			response = await httpRequest(baseUrl, '/admin/invoices/2/edit', { cookie });
			assert.equal(response.status, 200);
			assert.match(response.text, /placeholder issuer details/);
			assert.match(response.text, /Complete business profile in Settings/);
			assert.doesNotMatch(response.text, /action="\?\/issue"/);

			response = await issueDraft(baseUrl, cookie, 2);
			assert.equal(response.status, 303);
			assert.equal(response.location, '/admin/invoices/2/edit?notice=profile-required');
			assert.equal(invoiceRow(db, 2)!.status, 'draft');
			assert.equal(invoiceRow(db, 2)!.number, null);
			assert.equal(invoiceRow(db, 2)!.issuer_snapshot, null);

			response = await postSettings(baseUrl, cookie);
			assert.equal(response.status, 200);
			assert.match(response.text, /Settings saved\./);

			response = await httpRequest(baseUrl, '/admin/invoices/2/edit', { cookie });
			assert.equal(response.status, 200);
			assert.match(response.text, /action="\?\/issue"/);
			assert.match(response.text, /JQ-2026-###/);

			response = await issueDraft(baseUrl, cookie, 2);
			assert.equal(response.status, 303);
			assert.equal(response.location, '/admin/invoices/2?notice=issued');

			const issued = invoiceRow(db, 2)!;
			assert.equal(issued.status, 'issued');
			assert.equal(issued.number, 'JQ-2026-001');
			assert.equal(issued.template, 'studio');
			assert.equal(issued.subtotal_cents, 180600);
			assert.equal(issued.tax_cents, 20769);
			assert.equal(issued.total_cents, 201369);
			assert.ok(Number.isSafeInteger(issued.issued_at));
			assert.deepEqual(JSON.parse(String(issued.issuer_snapshot)), {
				name: 'Juaniquillo Studio',
				address: '123 Calle Sol\nSan Juan, PR 00901',
				contact: 'hello@juaniquillo.test · (787) 555-0100',
				taxId: 'EIN / Tax ID: 12-3456789',
				footerName: 'Juaniquillo Studio'
			});
			assert.deepEqual(JSON.parse(String(issued.client_snapshot)), {
				name: 'Aimee Núñez',
				company: 'Interactive Shore, PSC',
				address: '[Client address]',
				email: '[client email]'
			});
			assert.equal(itemRows(db, 2).length, 2);
			assert.equal(invoiceRow(db, 1)!.number, 'HDLC-2026-001');

			response = await httpRequest(baseUrl, '/admin/invoices/2?notice=issued', { cookie });
			assert.equal(response.status, 200);
			assert.match(response.text, /Invoice issued and locked\./);
			assert.match(response.text, /data-template="studio"/);
			assert.match(response.text, /JQ-2026-001/);
			assert.match(response.text, /Tax \(IVU\) · 11\.5%/);
			assert.match(response.text, /USD 2,013\.69/);
			assert.match(response.text, /Download PDF/);

			response = await httpRequest(baseUrl, '/admin/invoices', { cookie });
			assert.equal(response.status, 200);
			assert.match(response.text, /JQ-2026-001/);
			assert.match(response.text, /2 invoices/);
			assert.match(response.text, /\/admin\/invoices\/2/);
			assert.doesNotMatch(response.text, /\/admin\/invoices\/2\/edit/);

			response = await httpRequest(baseUrl, '/admin', { cookie });
			assert.equal(response.status, 200);
			assert.match(response.text, /Issued invoices[\s\S]*?stat-value[^>]*>2</);

			response = await issueDraft(baseUrl, cookie, 2);
			assert.equal(response.status, 303);
			assert.equal(response.location, '/admin/invoices/2?notice=locked');
			assert.equal(invoiceRow(db, 2)!.number, 'JQ-2026-001');

			response = await saveDraft(baseUrl, cookie, 2, { template: 'classic' });
			assert.equal(response.status, 303);
			assert.equal(response.location, '/admin/invoices/2?notice=locked');
			assert.equal(invoiceRow(db, 2)!.number, 'JQ-2026-001');

			response = await httpRequest(baseUrl, '/admin/invoices/2/edit?/delete', {
				method: 'POST',
				cookie,
				form: formEntries([])
			});
			assert.equal(response.status, 303);
			assert.equal(response.location, '/admin/invoices/2?notice=locked');
			assert.equal(invoiceRow(db, 2)!.number, 'JQ-2026-001');

			response = await postSettings(baseUrl, cookie, 'classic', {
				issuerName: 'Renamed Studio',
				issuerAddress: '9 New Address',
				issuerContact: 'new@studio.test',
				issuerTaxId: 'EIN 99-9999999',
				issuerFooterName: 'Renamed Studio'
			});
			assert.equal(response.status, 200);
			response = await httpRequest(baseUrl, '/admin/clients/1/edit?/save', {
				method: 'POST',
				cookie,
				form: formEntries([
					['name', 'Renamed Client'],
					['company', 'Different Company'],
					['email', 'renamed@example.test'],
					['address', '99 New Address']
				])
			});
			assert.equal(response.status, 303);

			response = await httpRequest(baseUrl, '/admin/invoices/2', { cookie });
			assert.equal(response.status, 200);
			assert.match(response.text, /Juaniquillo Studio/);
			assert.match(response.text, /Aimee Núñez/);
			assert.match(response.text, /data-template="studio"/);
			assert.doesNotMatch(response.text, /Renamed Studio/);
			assert.doesNotMatch(response.text, /Renamed Client/);

			response = await httpRequest(baseUrl, '/admin/invoices/2/edit', { cookie });
			assert.equal(response.status, 303);
			assert.equal(response.location, '/admin/invoices/2?notice=locked');
		} finally {
			db.close();
		}
	});
});

test('issuing: numbering, templates, archived clients, no-items, and concurrency', async () => {
	await withTestApp(async ({ baseUrl, databasePath }) => {
		const { cookie } = await login(baseUrl);
		const db = new Database(databasePath);

		try {
			let response = await postSettings(baseUrl, cookie);
			assert.equal(response.status, 200);

			response = await createDraft(baseUrl, cookie, { template: 'minimal' });
			assert.equal(response.location, '/admin/invoices/2/edit?notice=created');
			response = await issueDraft(baseUrl, cookie, 2);
			assert.equal(response.status, 303);
			assert.equal(response.location, '/admin/invoices/2?notice=issued');
			assert.equal(invoiceRow(db, 2)!.number, 'JQ-2026-001');
			assert.equal(invoiceRow(db, 2)!.template, 'minimal');

			response = await createDraft(baseUrl, cookie, { template: 'editorial' });
			assert.equal(response.location, '/admin/invoices/3/edit?notice=created');
			response = await issueDraft(baseUrl, cookie, 3);
			assert.equal(invoiceRow(db, 3)!.number, 'JQ-2026-002');

			response = await createDraft(baseUrl, cookie, {
				template: 'ledger',
				issueDate: '2025-06-15'
			});
			assert.equal(response.location, '/admin/invoices/4/edit?notice=created');
			response = await issueDraft(baseUrl, cookie, 4);
			assert.equal(invoiceRow(db, 4)!.number, 'JQ-2025-001');

			response = await postSettings(baseUrl, cookie, 'classic', { invoicePrefix: 'ABC' });
			assert.equal(response.status, 200);
			response = await createDraft(baseUrl, cookie, { template: 'classic' });
			assert.equal(response.location, '/admin/invoices/5/edit?notice=created');
			response = await issueDraft(baseUrl, cookie, 5);
			assert.equal(invoiceRow(db, 5)!.number, 'ABC-2026-001');

			response = await postSettings(baseUrl, cookie, 'classic', { invoicePrefix: 'JQ' });
			response = await createDraft(baseUrl, cookie, { template: 'classic' });
			assert.equal(response.location, '/admin/invoices/6/edit?notice=created');
			response = await issueDraft(baseUrl, cookie, 6);
			assert.equal(invoiceRow(db, 6)!.number, 'JQ-2026-003');

			response = await createDraft(baseUrl, cookie, { template: 'classic' });
			assert.equal(response.location, '/admin/invoices/7/edit?notice=created');
			response = await httpRequest(baseUrl, '/admin/clients/1/edit?/archive', {
				method: 'POST',
				cookie,
				form: formEntries([])
			});
			assert.equal(response.status, 303);
			response = await issueDraft(baseUrl, cookie, 7);
			assert.equal(response.status, 303);
			assert.equal(response.location, '/admin/invoices/7?notice=issued');
			assert.equal(invoiceRow(db, 7)!.number, 'JQ-2026-004');
			assert.equal(
				(JSON.parse(String(invoiceRow(db, 7)!.client_snapshot)) as { name: string }).name,
				'Aimee Núñez'
			);

			response = await httpRequest(baseUrl, '/admin/clients/new?/save', {
				method: 'POST',
				cookie,
				form: formEntries([
					['name', 'Bob Stone'],
					['company', 'Northwind Studio'],
					['email', 'bob@northwind.test'],
					['address', '45 Harbor Ave']
				])
			});
			assert.equal(response.status, 303);
			const bob = db.prepare("select id from clients where name = 'Bob Stone'").get() as {
				id: number;
			};

			response = await createDraft(baseUrl, cookie, {
				clientId: String(bob.id),
				title: 'No-item draft'
			});
			assert.equal(response.location, '/admin/invoices/8/edit?notice=created');
			db.prepare('delete from invoice_items where invoice_id = 8').run();
			response = await issueDraft(baseUrl, cookie, 8);
			assert.equal(response.status, 303);
			assert.equal(response.location, '/admin/invoices/8/edit?notice=no-items');
			assert.equal(invoiceRow(db, 8)!.status, 'draft');
			assert.equal(invoiceRow(db, 8)!.number, null);

			response = await createDraft(baseUrl, cookie, {
				clientId: String(bob.id),
				title: 'Concurrent draft'
			});
			assert.equal(response.location, '/admin/invoices/9/edit?notice=created');
			const [first, second] = await Promise.all([
				issueDraft(baseUrl, cookie, 9),
				issueDraft(baseUrl, cookie, 9)
			]);
			assert.equal(first.status, 303);
			assert.equal(second.status, 303);
			assert.deepEqual([first.location, second.location].sort(), [
				'/admin/invoices/9?notice=issued',
				'/admin/invoices/9?notice=locked'
			]);
			assert.equal(invoiceRow(db, 9)!.status, 'issued');
			assert.equal(invoiceRow(db, 9)!.number, 'JQ-2026-005');

			response = await issueDraft(baseUrl, cookie, 999);
			assert.equal(response.status, 404);

			const numbers = [1, 2, 3, 4, 5, 6, 7, 9].map((id) => invoiceRow(db, id)!.number as string);
			assert.deepEqual(numbers, [
				'HDLC-2026-001',
				'JQ-2026-001',
				'JQ-2026-002',
				'JQ-2025-001',
				'ABC-2026-001',
				'JQ-2026-003',
				'JQ-2026-004',
				'JQ-2026-005'
			]);
			assert.equal(invoiceRow(db, 8)!.number, null);

			response = await httpRequest(baseUrl, '/admin', { cookie });
			assert.equal(response.status, 200);
			assert.match(response.text, /Issued invoices[\s\S]*?stat-value[^>]*>8</);
			assert.match(response.text, /Draft invoices[\s\S]*?stat-value[^>]*>1</);
			assert.match(response.text, /Active clients[\s\S]*?stat-value[^>]*>1</);

			for (const [id, template] of [
				[1, 'classic'],
				[2, 'minimal'],
				[3, 'editorial'],
				[4, 'ledger'],
				[5, 'classic'],
				[6, 'classic'],
				[7, 'classic'],
				[9, 'classic']
			] as const) {
				response = await httpRequest(baseUrl, `/admin/invoices/${id}`, { cookie });
				assert.equal(response.status, 200);
				assert.match(response.text, new RegExp(`data-template="${template}"`));
				assert.match(response.text, /Download PDF/);
			}

			assert.equal(settingsRow(db).issuer_name, 'Juaniquillo Studio');
			assert.equal(settingsRow(db).invoice_prefix, 'JQ');
		} finally {
			db.close();
		}
	});
});

test('issue confirmation, voiding, and replacement draft workflow', async () => {
	await withTestApp(async ({ baseUrl, databasePath }) => {
		const { cookie } = await login(baseUrl);
		const db = new Database(databasePath, { readonly: true });
		const allInvoices = () =>
			(db.prepare('select id from invoices order by id').all() as Array<{ id: number }>).map(
				(row) => row.id
			);

		try {
			let response = await postSettings(baseUrl, cookie, 'studio');
			assert.equal(response.status, 200);

			const richEntries = formEntries([
				['clientId', '1'],
				['template', 'editorial'],
				['statusLabel', 'Deposit · 50%'],
				['issueDate', '2026-12-21'],
				['dueDateLabel', 'Due in 30 days'],
				['taxMode', 'tax'],
				['taxRate', '11.5'],
				['terms', '50% deposit on signing.\nSecond line.'],
				['paymentInstructions', 'ACH or bank transfer.'],
				['notes', 'Thank you for your business.'],
				['balanceEnabled', 'on'],
				['balanceLabel', 'Balance on delivery'],
				['balanceAmount', '1,000.00'],
				['itemTitle', 'Design sprint'],
				['itemDescription', 'Discovery and wireframes\nTwo workshops'],
				['itemQuantity', '1.5'],
				['itemUnitPrice', '1,000.00'],
				['itemTitle', 'Hosting'],
				['itemDescription', ''],
				['itemQuantity', '12'],
				['itemUnitPrice', '25.50']
			]);
			response = await httpRequest(baseUrl, '/admin/invoices/new?/save', {
				method: 'POST',
				cookie,
				form: richEntries
			});
			assert.equal(response.location, '/admin/invoices/2/edit?notice=created');

			response = await httpRequest(baseUrl, '/admin/invoices/2/edit', { cookie });
			const detailsTag = response.text.match(/<details[^>]*class="issue-confirm[^"]*"[^>]*>/)?.[0];
			assert.ok(detailsTag);
			assert.doesNotMatch(detailsTag, /\bopen\b/);
			assert.match(response.text, /Review and issue invoice/);
			assert.match(response.text, /Permanent action:/);
			assert.match(response.text, /name="confirmIssue"/);
			assert.match(response.text, /value="yes"/);
			assert.match(response.text, /Yes, issue and lock invoice/);

			response = await issueDraft(baseUrl, cookie, 2, false);
			assert.equal(response.status, 303);
			assert.equal(response.location, '/admin/invoices/2/edit?notice=confirm-required');
			assert.equal(invoiceRow(db, 2)!.status, 'draft');
			assert.equal(invoiceRow(db, 2)!.number, null);
			assert.equal(invoiceRow(db, 2)!.issued_at, null);

			response = await httpRequest(baseUrl, '/admin/invoices/2/edit?notice=confirm-required', {
				cookie
			});
			assert.equal(response.status, 200);
			assert.match(response.text, /Confirm issuing before locking the invoice\./);
			assert.match(response.text, /notice[^"]*warning/);

			response = await issueDraft(baseUrl, cookie, 2, true);
			assert.equal(response.status, 303);
			assert.equal(response.location, '/admin/invoices/2?notice=issued');
			assert.equal(invoiceRow(db, 2)!.status, 'issued');
			assert.equal(invoiceRow(db, 2)!.number, 'JQ-2026-001');
			assert.equal(invoiceRow(db, 2)!.voided_at, null);

			response = await httpRequest(baseUrl, '/admin/invoices/2', { cookie });
			assert.equal(response.status, 200);
			assert.match(response.text, /Issued invoice/);
			assert.match(response.text, /Void this invoice/);
			assert.match(response.text, /action="\?\/void"/);
			assert.doesNotMatch(response.text, /Create replacement draft/);
			assert.doesNotMatch(response.text, /class="void-overlay/);

			response = await httpRequest(baseUrl, '/admin/invoices/2?/duplicate', {
				method: 'POST',
				cookie,
				form: formEntries([])
			});
			assert.equal(response.status, 303);
			assert.equal(response.location, '/admin/invoices/2?notice=void-first');
			assert.deepEqual(allInvoices(), [1, 2]);

			response = await httpRequest(baseUrl, '/admin/invoices/2?notice=void-first', { cookie });
			assert.equal(response.status, 200);
			assert.match(response.text, /Void this invoice before creating a replacement draft\./);
			assert.match(response.text, /notice[^"]*warning/);

			response = await httpRequest(baseUrl, '/admin/invoices/2?/void', {
				method: 'POST',
				cookie,
				form: formEntries([['voidReason', 'x'.repeat(301)]])
			});
			assert.equal(response.status, 303);
			assert.equal(response.location, '/admin/invoices/2?notice=reason-too-long');
			assert.equal(invoiceRow(db, 2)!.voided_at, null);

			const issuedSnapshot = JSON.stringify(invoiceRow(db, 2)!.issuer_snapshot);
			const issuedClientSnapshot = JSON.stringify(invoiceRow(db, 2)!.client_snapshot);
			const issuedItems = itemRows(db, 2);

			response = await httpRequest(baseUrl, '/admin/invoices/2?/void', {
				method: 'POST',
				cookie,
				form: formEntries([['voidReason', '  Issued   by mistake  ']])
			});
			assert.equal(response.status, 303);
			assert.equal(response.location, '/admin/invoices/2?notice=voided');

			const voided = invoiceRow(db, 2)!;
			assert.ok(Number.isSafeInteger(voided.voided_at));
			assert.equal(voided.void_reason, 'Issued by mistake');
			assert.equal(voided.number, 'JQ-2026-001');
			assert.equal(voided.status, 'issued');
			assert.equal(voided.template, 'editorial');
			assert.equal(voided.total_cents, 201369);
			assert.equal(JSON.stringify(voided.issuer_snapshot), issuedSnapshot);
			assert.equal(JSON.stringify(voided.client_snapshot), issuedClientSnapshot);
			assert.deepEqual(itemRows(db, 2), issuedItems);

			response = await httpRequest(baseUrl, '/admin/invoices/2?notice=voided', { cookie });
			assert.equal(response.status, 200);
			assert.match(response.text, /Voided invoice/);
			assert.match(response.text, /Invoice voided\. Its number is kept for records\./);
			assert.match(response.text, /Void reason:/);
			assert.match(response.text, /Issued by mistake/);
			assert.match(response.text, /class="void-overlay/);
			assert.match(response.text, />VOID</);
			assert.match(response.text, /Download voided copy/);
			assert.match(response.text, /Create replacement draft/);
			assert.match(response.text, /action="\?\/duplicate"/);
			assert.doesNotMatch(response.text, /Void this invoice/);
			assert.doesNotMatch(response.text, /action="\?\/void"/);
			assert.match(response.text, /data-template="editorial"/);

			response = await httpRequest(baseUrl, '/admin/invoices/2?/void', {
				method: 'POST',
				cookie,
				form: formEntries([])
			});
			assert.equal(response.status, 303);
			assert.equal(response.location, '/admin/invoices/2?notice=already-voided');

			response = await httpRequest(baseUrl, '/admin/invoices/2/edit?/delete', {
				method: 'POST',
				cookie,
				form: formEntries([])
			});
			assert.equal(response.status, 303);
			assert.equal(response.location, '/admin/invoices/2?notice=locked');
			assert.equal(invoiceRow(db, 2)!.number, 'JQ-2026-001');

			response = await httpRequest(baseUrl, '/admin/invoices/2/edit', { cookie });
			assert.equal(response.status, 303);
			assert.equal(response.location, '/admin/invoices/2?notice=locked');

			response = await httpRequest(baseUrl, '/admin/invoices?status=issued', { cookie });
			assert.equal(response.status, 200);
			assert.match(response.text, /HDLC-2026-001/);
			assert.doesNotMatch(response.text, /JQ-2026-001/);
			assert.match(response.text, /1 invoice/);

			response = await httpRequest(baseUrl, '/admin/invoices?status=voided', { cookie });
			assert.equal(response.status, 200);
			assert.match(response.text, /Voided invoices/);
			assert.match(response.text, /JQ-2026-001/);
			assert.match(response.text, /Voided/);
			assert.match(response.text, /1 invoice/);

			response = await httpRequest(baseUrl, '/admin', { cookie });
			assert.equal(response.status, 200);
			assert.match(response.text, /Issued invoices[\s\S]*?stat-value[^>]*>1</);
			assert.match(response.text, /Voided invoices[\s\S]*?stat-value[^>]*>1</);

			response = await createDraft(baseUrl, cookie, { template: 'classic' });
			assert.equal(response.location, '/admin/invoices/3/edit?notice=created');
			response = await httpRequest(baseUrl, '/admin/invoices/3?/void', {
				method: 'POST',
				cookie,
				form: formEntries([])
			});
			assert.equal(response.status, 303);
			assert.equal(response.location, '/admin/invoices/3/edit');
			assert.equal(invoiceRow(db, 3)!.voided_at, null);
			assert.equal(invoiceRow(db, 3)!.status, 'draft');

			response = await httpRequest(baseUrl, '/admin/invoices/3?/duplicate', {
				method: 'POST',
				cookie,
				form: formEntries([])
			});
			assert.equal(response.status, 303);
			assert.equal(response.location, '/admin/invoices/3/edit');

			response = await httpRequest(baseUrl, '/admin/invoices/2?/duplicate', {
				method: 'POST',
				cookie,
				form: formEntries([])
			});
			assert.equal(response.status, 303);
			assert.equal(response.location, '/admin/invoices/4/edit?notice=duplicated');

			const replacement = invoiceRow(db, 4)!;
			assert.equal(replacement.status, 'draft');
			assert.equal(replacement.number, null);
			assert.equal(replacement.client_id, 1);
			assert.equal(replacement.template, 'editorial');
			assert.equal(replacement.status_label, 'Deposit · 50%');
			assert.equal(replacement.issue_date, '2026-12-21');
			assert.equal(replacement.due_date_label, 'Due in 30 days');
			assert.equal(replacement.currency, 'USD');
			assert.equal(replacement.tax_rate_bps, 1150);
			assert.equal(replacement.subtotal_cents, 180600);
			assert.equal(replacement.tax_cents, 20769);
			assert.equal(replacement.total_cents, 201369);
			assert.equal(replacement.balance_label, 'Balance on delivery');
			assert.equal(replacement.balance_cents, 100000);
			assert.equal(replacement.terms, '50% deposit on signing.\nSecond line.');
			assert.equal(replacement.payment_instructions, 'ACH or bank transfer.');
			assert.equal(replacement.notes, 'Thank you for your business.');
			assert.equal(replacement.issuer_snapshot, null);
			assert.equal(replacement.client_snapshot, null);
			assert.equal(replacement.issued_at, null);
			assert.equal(replacement.voided_at, null);
			assert.equal(replacement.void_reason, '');

			const replacementItems = itemRows(db, 4);
			assert.equal(replacementItems.length, 2);
			assert.deepEqual(
				replacementItems.map((item) => ({
					position: item.position,
					title: item.title,
					description: item.description,
					quantityMilli: item.quantity_milli,
					unitPriceCents: item.unit_price_cents,
					amountCents: item.amount_cents
				})),
				issuedItems.map((item) => ({
					position: item.position,
					title: item.title,
					description: item.description,
					quantityMilli: item.quantity_milli,
					unitPriceCents: item.unit_price_cents,
					amountCents: item.amount_cents
				}))
			);

			response = await httpRequest(baseUrl, '/admin/invoices/2', { cookie });
			assert.equal(response.status, 200);
			assert.equal(invoiceRow(db, 2)!.number, 'JQ-2026-001');
			assert.equal(invoiceRow(db, 2)!.void_reason, 'Issued by mistake');
			assert.deepEqual(itemRows(db, 2), issuedItems);

			response = await httpRequest(baseUrl, '/admin/invoices/4/edit?notice=duplicated', {
				cookie
			});
			assert.equal(response.status, 200);
			assert.match(
				response.text,
				/Replacement draft created from the voided invoice\. Review it, then issue it when ready\./
			);
			assert.equal(isChecked(response.text, 'template', 'editorial'), true);
			assert.match(response.text, /value="Design sprint"/);

			response = await issueDraft(baseUrl, cookie, 4, true);
			assert.equal(response.status, 303);
			assert.equal(response.location, '/admin/invoices/4?notice=issued');
			assert.equal(invoiceRow(db, 4)!.status, 'issued');
			assert.equal(invoiceRow(db, 4)!.number, 'JQ-2026-002');
			assert.equal(invoiceRow(db, 4)!.template, 'editorial');
			assert.equal(invoiceRow(db, 4)!.voided_at, null);

			response = await httpRequest(baseUrl, '/admin/invoices/4?notice=issued', { cookie });
			assert.equal(response.status, 200);
			assert.match(response.text, /JQ-2026-002/);
			assert.match(response.text, /data-template="editorial"/);
			assert.doesNotMatch(response.text, /class="void-overlay/);

			response = await httpRequest(baseUrl, '/admin', { cookie });
			assert.equal(response.status, 200);
			assert.match(response.text, /Issued invoices[\s\S]*?stat-value[^>]*>2</);
			assert.match(response.text, /Draft invoices[\s\S]*?stat-value[^>]*>1</);
			assert.match(response.text, /Voided invoices[\s\S]*?stat-value[^>]*>1</);

			response = await httpRequest(baseUrl, '/admin/invoices/999?/void', {
				method: 'POST',
				cookie,
				form: formEntries([])
			});
			assert.equal(response.status, 404);
			response = await httpRequest(baseUrl, '/admin/invoices/999?/duplicate', {
				method: 'POST',
				cookie,
				form: formEntries([])
			});
			assert.equal(response.status, 404);
		} finally {
			db.close();
		}
	});
});

test('invoice translation: Spanish labels, dates, watermarks, locking, and replacement copy', async () => {
	await withTestApp(async ({ baseUrl, databasePath }) => {
		const { cookie } = await login(baseUrl);
		const db = new Database(databasePath, { readonly: true });

		try {
			let response = await postSettings(baseUrl, cookie, 'studio', {
				defaultInvoiceLanguage: 'fr'
			});
			assert.equal(response.status, 400);
			assert.match(response.text, /Choose a valid invoice language\./);
			assert.equal(settingsRow(db).default_invoice_language, 'en');

			response = await postSettings(baseUrl, cookie, 'studio', {
				defaultInvoiceLanguage: 'es'
			});
			assert.equal(response.status, 200);
			assert.match(response.text, /Settings saved\./);
			assert.equal(settingsRow(db).default_invoice_language, 'es');

			response = await httpRequest(baseUrl, '/admin/settings', { cookie });
			assert.equal(response.status, 200);
			assert.equal(isChecked(response.text, 'defaultInvoiceLanguage', 'es'), true);
			assert.equal(isChecked(response.text, 'defaultInvoiceLanguage', 'en'), false);
			assert.match(response.text, /Default invoice language/);
			assert.match(response.text, /Factura · Vence · Total a pagar/);

			response = await httpRequest(baseUrl, '/admin/invoices/new', { cookie });
			assert.equal(response.status, 200);
			assert.equal(isChecked(response.text, 'template', 'studio'), true);
			assert.equal(isChecked(response.text, 'language', 'es'), true);
			assert.match(response.text, /Invoice language/);
			assert.match(response.text, /Translates invoice labels and dates/);
			assert.match(response.text, /Factura · Vence · Total a pagar/);

			const richEntries = (language: string) =>
				formEntries([
					['clientId', '1'],
					['template', 'editorial'],
					['language', language],
					['statusLabel', 'Deposit · 50%'],
					['issueDate', '2026-12-21'],
					['dueDateLabel', 'Due in 30 days'],
					['taxMode', 'tax'],
					['taxRate', '11.5'],
					['terms', '50% deposit on signing.\nSecond line.'],
					['paymentInstructions', 'ACH or bank transfer.'],
					['notes', 'Thank you for your business.'],
					['balanceEnabled', 'on'],
					['balanceLabel', 'Balance on delivery'],
					['balanceAmount', '1,000.00'],
					['itemTitle', 'Design sprint'],
					['itemDescription', 'Discovery and wireframes\nTwo workshops'],
					['itemQuantity', '1.5'],
					['itemUnitPrice', '1,000.00'],
					['itemTitle', 'Hosting'],
					['itemDescription', 'Managed hosting'],
					['itemQuantity', '12'],
					['itemUnitPrice', '25.50']
				]);
			response = await httpRequest(baseUrl, '/admin/invoices/new?/save', {
				method: 'POST',
				cookie,
				form: richEntries('es')
			});
			assert.equal(response.status, 303);
			assert.equal(response.location, '/admin/invoices/2/edit?notice=created');
			assert.equal(invoiceRow(db, 2)!.language, 'es');
			assert.equal(invoiceRow(db, 2)!.template, 'editorial');

			response = await httpRequest(baseUrl, '/admin/invoices/2/edit', { cookie });
			assert.equal(response.status, 200);
			assert.equal(isChecked(response.text, 'template', 'editorial'), true);
			assert.equal(isChecked(response.text, 'language', 'es'), true);
			assert.equal(isChecked(response.text, 'language', 'en'), false);

			response = await httpRequest(baseUrl, '/admin/invoices/2/edit?/save', {
				method: 'POST',
				cookie,
				form: richEntries('fr')
			});
			assert.equal(response.status, 400);
			assert.match(response.text, /Choose a valid invoice language\./);
			assert.equal(invoiceRow(db, 2)!.language, 'es');

			response = await httpRequest(baseUrl, '/admin/invoices/2/edit?/save', {
				method: 'POST',
				cookie,
				form: richEntries('en')
			});
			assert.equal(response.status, 200);
			assert.equal(invoiceRow(db, 2)!.language, 'en');

			response = await httpRequest(baseUrl, '/admin/invoices/2/edit?/save', {
				method: 'POST',
				cookie,
				form: richEntries('es')
			});
			assert.equal(response.status, 200);
			assert.equal(invoiceRow(db, 2)!.language, 'es');

			response = await issueDraft(baseUrl, cookie, 2, true);
			assert.equal(response.status, 303);
			assert.equal(response.location, '/admin/invoices/2?notice=issued');
			assert.equal(invoiceRow(db, 2)!.number, 'JQ-2026-001');
			assert.equal(invoiceRow(db, 2)!.language, 'es');

			response = await httpRequest(baseUrl, '/admin/invoices/2?notice=issued', { cookie });
			assert.equal(response.status, 200);
			assert.match(response.text, /data-template="editorial"/);
			assert.match(response.text, /Issued invoice/);
			assert.match(response.text, /Download PDF/);
			assert.match(response.text, /Void this invoice/);
			for (const text of [
				'Factura',
				'Documento de facturación',
				'Número de factura',
				'De',
				'Facturar a',
				'Fecha',
				'Vence',
				'Moneda',
				'Descripción',
				'Cant.',
				'Precio',
				'Importe',
				'Condiciones',
				'Pago',
				'Notas',
				'Total a pagar',
				'21 de diciembre de 2026',
				'50% deposit on signing.',
				'ACH or bank transfer.',
				'Thank you for your business.',
				'Balance on delivery'
			]) {
				assert.ok(response.text.includes(text), `Missing Spanish/entered text: ${text}`);
			}
			assert.match(response.text, /IVU[\s\S]{0,100}11\.5%/);
			for (const english of [
				'Bill to',
				'Total due',
				'Not included',
				'December 21, 2026',
				'Billing document',
				'Invoice number'
			]) {
				assert.ok(!response.text.includes(english), `Unexpected English label: ${english}`);
			}

			response = await httpRequest(baseUrl, '/admin/invoices/2?/void', {
				method: 'POST',
				cookie,
				form: formEntries([['voidReason', 'Issued by mistake']])
			});
			assert.equal(response.status, 303);
			assert.equal(response.location, '/admin/invoices/2?notice=voided');
			assert.equal(invoiceRow(db, 2)!.language, 'es');

			response = await httpRequest(baseUrl, '/admin/invoices/2?notice=voided', { cookie });
			assert.equal(response.status, 200);
			assert.match(response.text, />ANULADA</);
			assert.doesNotMatch(response.text, />VOID</);
			assert.match(response.text, /Facturar a/);
			assert.match(response.text, /Download voided copy/);

			response = await httpRequest(baseUrl, '/admin/invoices/2?/duplicate', {
				method: 'POST',
				cookie,
				form: formEntries([])
			});
			assert.equal(response.status, 303);
			assert.equal(response.location, '/admin/invoices/3/edit?notice=duplicated');
			assert.equal(invoiceRow(db, 3)!.language, 'es');
			assert.equal(invoiceRow(db, 3)!.template, 'editorial');

			response = await httpRequest(baseUrl, '/admin/invoices/3/edit?notice=duplicated', { cookie });
			assert.equal(response.status, 200);
			assert.equal(isChecked(response.text, 'language', 'es'), true);
			assert.match(response.text, /Replacement draft created/);

			response = await issueDraft(baseUrl, cookie, 3, true);
			assert.equal(response.status, 303);
			assert.equal(response.location, '/admin/invoices/3?notice=issued');
			assert.equal(invoiceRow(db, 3)!.number, 'JQ-2026-002');
			assert.equal(invoiceRow(db, 3)!.language, 'es');

			response = await httpRequest(baseUrl, '/admin/invoices/1', { cookie });
			assert.equal(response.status, 200);
			assert.match(response.text, /Bill to/);
			assert.match(response.text, /Total due/);
			assert.match(response.text, /December 9, 2026/);
			assert.doesNotMatch(response.text, /Facturar a/);
			assert.doesNotMatch(response.text, /Total a pagar/);
			assert.equal(invoiceRow(db, 1)!.language, 'en');

			let nextId = 4;
			let sequence = 3;
			for (const template of ['classic', 'minimal', 'studio', 'ledger']) {
				response = await createDraft(baseUrl, cookie, { template, language: 'es' });
				assert.equal(response.status, 303);
				assert.equal(response.location, `/admin/invoices/${nextId}/edit?notice=created`);

				response = await issueDraft(baseUrl, cookie, nextId, true);
				assert.equal(response.status, 303);
				assert.equal(response.location, `/admin/invoices/${nextId}?notice=issued`);
				const row = invoiceRow(db, nextId)!;
				assert.equal(row.number, `JQ-2026-00${sequence}`);
				assert.equal(row.template, template);
				assert.equal(row.language, 'es');

				response = await httpRequest(baseUrl, `/admin/invoices/${nextId}`, { cookie });
				assert.equal(response.status, 200);
				assert.match(response.text, new RegExp(`data-template="${template}"`));
				for (const text of [
					'Factura',
					'Facturar a',
					'Descripción',
					'Importe',
					'Condiciones',
					'Pago',
					'Notas',
					'No incluido',
					'Total a pagar',
					'21 de diciembre de 2026'
				]) {
					assert.ok(response.text.includes(text), `Missing Spanish text for ${template}: ${text}`);
				}
				for (const english of ['Bill to', 'Total due', 'Not included', 'December 21, 2026']) {
					assert.ok(
						!response.text.includes(english),
						`Unexpected English label for ${template}: ${english}`
					);
				}

				nextId += 1;
				sequence += 1;
			}

			response = await createDraft(baseUrl, cookie, { template: 'classic' });
			assert.equal(response.status, 303);
			assert.equal(response.location, '/admin/invoices/8/edit?notice=created');
			assert.equal(invoiceRow(db, 8)!.language, 'en');
		} finally {
			db.close();
		}
	});
});
