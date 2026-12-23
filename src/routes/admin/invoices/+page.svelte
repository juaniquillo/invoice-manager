<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	type InvoiceRow = PageData['invoices'][number];

	const invoicesBase = resolve('/admin/invoices');
	const newInvoiceHref = resolve('/admin/invoices/new');
	const statusFilters = [
		{ value: 'all', label: 'All' },
		{ value: 'draft', label: 'Drafts' },
		{ value: 'issued', label: 'Issued' },
		{ value: 'voided', label: 'Voided' }
	] as const;

	function filterQuery(
		status: 'all' | 'draft' | 'issued' | 'voided',
		includeSearch = true
	): '' | `?${string}` {
		const parts: string[] = [];
		if (includeSearch && data.q) parts.push(`q=${encodeURIComponent(data.q)}`);
		if (status !== 'all') parts.push(`status=${status}`);
		return parts.length > 0 ? `?${parts.join('&')}` : '';
	}

	function listHeading(): string {
		if (data.q) return 'Search results';
		if (data.status === 'draft') return 'Draft invoices';
		if (data.status === 'issued') return 'Issued invoices';
		if (data.status === 'voided') return 'Voided invoices';
		return 'All invoices';
	}

	const countLabel = $derived(
		data.invoices.length === 1 ? '1 invoice' : `${data.invoices.length} invoices`
	);
</script>

<svelte:head>
	<title>Invoices · Invoice Manager</title>
</svelte:head>

{#snippet invoiceRow(invoice: InvoiceRow)}
	<span class="doc-icon" aria-hidden="true">
		<svg
			viewBox="0 0 24 24"
			width="19"
			height="19"
			fill="none"
			stroke="currentColor"
			stroke-width="1.8"
			stroke-linecap="round"
			stroke-linejoin="round"
		>
			<path d="M7 3h7l4 4v14H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
			<path d="M14 3v4h4" />
			<path d="M9 12h6M9 16h5" />
		</svg>
	</span>
	<span class="identity">
		<span class="invoice-number">{invoice.number ?? 'Draft'}</span>
		{#if invoice.statusLabel}
			<span class="status-label">{invoice.statusLabel}</span>
		{/if}
	</span>
	<span class="client">
		<span class="client-name">{invoice.clientName}</span>
		{#if invoice.clientCompany}
			<span class="company">{invoice.clientCompany}</span>
		{/if}
	</span>
	<span class="date">{invoice.issueDateLabel}</span>
	<span class="total">{invoice.totalFormatted}</span>
	<span class="row-meta">
		<span
			class="status-badge"
			class:draft={invoice.state === 'draft'}
			class:voided={invoice.state === 'voided'}
		>
			{invoice.state === 'draft' ? 'Draft' : invoice.state === 'voided' ? 'Voided' : 'Issued'}
		</span>
		{#if invoice.state === 'draft'}
			<span class="edit-label">Edit</span>
		{:else}
			<span class="edit-label">Download</span>
		{/if}
	</span>
{/snippet}

<div class="page">
	<header class="page-head">
		<div>
			<p class="kicker">Invoices</p>
			<h1>Invoices</h1>
			<p class="lede">
				Prepare drafts, refine line items, and keep every invoice in one place. Drafts stay editable
				and unnumbered until you issue them; issued invoices are locked and ready to download;
				voided invoices stay on record without reusing their numbers.
			</p>
		</div>

		<a class="primary-button" href={newInvoiceHref}>
			<svg
				aria-hidden="true"
				viewBox="0 0 24 24"
				width="17"
				height="17"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				stroke-linecap="round"
			>
				<path d="M12 5v14M5 12h14" />
			</svg>
			New invoice
		</a>
	</header>

	{#if data.notice}
		<p class="notice" role="status">{data.notice}</p>
	{/if}

	<section class="list-panel" aria-labelledby="invoice-list-title">
		<div class="panel-toolbar">
			<search class="search">
				<form method="GET" action={invoicesBase}>
					{#if data.status !== 'all'}
						<input type="hidden" name="status" value={data.status} />
					{/if}
					<label class="visually-hidden" for="invoice-search">Search invoices</label>
					<input
						id="invoice-search"
						class="search-input"
						type="search"
						name="q"
						value={data.q}
						placeholder="Number, client, company, or status label"
						spellcheck="false"
						enterkeyhint="search"
					/>
					<button type="submit" class="search-button">Search</button>
					{#if data.q}
						<a
							class="clear-link"
							href={resolve(`/admin/invoices${filterQuery(data.status, false)}`)}
						>
							Clear
						</a>
					{/if}
				</form>
			</search>

			<nav class="status-tabs" aria-label="Filter invoices by status">
				{#each statusFilters as filter (filter.value)}
					<a
						href={resolve(`/admin/invoices${filterQuery(filter.value)}`)}
						aria-current={data.status === filter.value ? 'page' : undefined}
					>
						{filter.label}
					</a>
				{/each}
			</nav>
		</div>

		<div class="list-head">
			<h2 id="invoice-list-title">{listHeading()}</h2>
			<p class="result-count">{countLabel}</p>
		</div>

		{#if data.invoices.length === 0}
			<div class="empty-state">
				{#if data.q}
					<p class="empty-title">No invoices match “{data.q}”.</p>
					<p>Try a different number, client, company, or status label.</p>
					<a
						class="secondary-link"
						href={resolve(`/admin/invoices${filterQuery(data.status, false)}`)}
					>
						Clear search
					</a>
				{:else if data.status === 'draft'}
					<p class="empty-title">No draft invoices yet.</p>
					<p>Start a new invoice to prepare line items and totals before issuing it.</p>
					<a class="secondary-link" href={newInvoiceHref}>New invoice</a>
				{:else if data.status === 'issued'}
					<p class="empty-title">No issued invoices yet.</p>
					<p>
						Once you issue a draft, its number is assigned and it appears here ready to download.
					</p>
					<a class="secondary-link" href={resolve('/admin/invoices?status=draft')}> View drafts </a>
				{:else if data.status === 'voided'}
					<p class="empty-title">No voided invoices.</p>
					<p>Voided invoices remain here with their numbers and saved details kept for records.</p>
				{:else}
					<p class="empty-title">No invoices yet.</p>
					<p>Create your first draft, add line items, and save it as you go.</p>
					<a class="secondary-link" href={newInvoiceHref}>New invoice</a>
				{/if}
			</div>
		{:else}
			<ul class="invoice-list" role="list">
				{#each data.invoices as invoice (invoice.id)}
					{@const rowHref =
						invoice.state === 'draft'
							? resolve('/admin/invoices/[id]/edit', { id: String(invoice.id) })
							: resolve('/admin/invoices/[id]', { id: String(invoice.id) })}
					<li>
						<a
							class="invoice-row"
							class:issued-row={invoice.state !== 'draft'}
							class:voided-row={invoice.state === 'voided'}
							href={rowHref}
						>
							{@render invoiceRow(invoice)}
						</a>
					</li>
				{/each}
			</ul>
		{/if}
	</section>
</div>

<style>
	.page {
		display: grid;
		gap: 26px;
	}

	.page-head {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		justify-content: space-between;
		gap: 18px 24px;
	}

	.page-head > div {
		max-width: 46rem;
	}

	.kicker {
		margin: 0 0 10px;
		color: var(--app-gold-ink);
		font-size: 11px;
		font-weight: 700;
		letter-spacing: 0.15em;
		text-transform: uppercase;
	}

	h1 {
		margin: 0;
		color: var(--app-text);
		font-family: var(--font-serif);
		font-size: clamp(2.2rem, 4vw, 2.9rem);
		font-weight: 700;
		letter-spacing: -0.03em;
		line-height: 1.08;
	}

	.lede {
		margin: 14px 0 0;
		color: var(--app-muted-strong);
		font-size: 15px;
		line-height: 1.65;
		text-wrap: pretty;
	}

	.primary-button {
		display: inline-flex;
		flex: none;
		align-items: center;
		justify-content: center;
		gap: 8px;
		min-height: 44px;
		padding: 10px 16px;
		border: 1px solid var(--app-primary-border);
		border-radius: 10px;
		background: var(--app-primary);
		box-shadow: var(--app-shadow-sm);
		color: var(--app-primary-text);
		font-size: 13px;
		font-weight: 700;
		text-decoration: none;
		white-space: nowrap;
		transition:
			background-color 0.15s ease,
			border-color 0.15s ease;
	}

	.primary-button:hover {
		border-color: var(--app-primary-hover);
		background: var(--app-primary-hover);
	}

	.notice {
		margin: 0;
		padding: 11px 14px;
		border: 1px solid var(--app-info-border);
		border-radius: 10px;
		background: var(--app-info-bg);
		color: var(--app-info-text);
		font-size: 13.5px;
		font-weight: 600;
		line-height: 1.5;
	}

	.list-panel {
		overflow: hidden;
		border: 1px solid var(--app-border);
		border-radius: 18px;
		background: var(--app-surface);
		box-shadow: var(--app-shadow-md);
	}

	.panel-toolbar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 14px 18px;
		padding: 18px 20px;
		border-bottom: 1px solid var(--app-border);
		background: var(--app-surface-soft);
	}

	.search {
		flex: 1 1 340px;
		min-width: 0;
	}

	.search form {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
	}

	.search-input {
		flex: 1 1 220px;
		min-width: 0;
		min-height: 44px;
		padding: 9px 13px;
		border: 1px solid var(--app-border-strong);
		border-radius: 10px;
		background: var(--app-surface);
		color: var(--app-ink);
		font: inherit;
		font-size: 1rem;
		line-height: 1.4;
	}

	.search-input:hover {
		border-color: var(--app-border-hover);
	}

	.search-input:focus {
		border-color: var(--app-primary);
	}

	.search-button {
		min-height: 44px;
		padding: 9px 15px;
		border: 1px solid var(--app-border-strong);
		border-radius: 10px;
		background: var(--app-surface);
		color: var(--app-text);
		font: inherit;
		font-size: 13px;
		font-weight: 700;
		cursor: pointer;
		transition:
			background-color 0.15s ease,
			border-color 0.15s ease;
	}

	.search-button:hover {
		border-color: var(--app-primary);
		background: var(--app-surface-soft);
	}

	.clear-link {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		padding: 4px 2px;
		color: var(--app-link);
		font-size: 12.5px;
		font-weight: 600;
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	.status-tabs {
		display: inline-flex;
		gap: 4px;
		padding: 4px;
		border: 1px solid var(--app-border);
		border-radius: 11px;
		background: var(--app-surface-soft);
	}

	.status-tabs a {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-height: 36px;
		padding: 6px 15px;
		border-radius: 8px;
		color: var(--app-muted-strong);
		font-size: 12.5px;
		font-weight: 600;
		text-decoration: none;
	}

	.status-tabs a:hover {
		background: var(--app-hover);
		color: var(--app-text);
	}

	.status-tabs a[aria-current='page'] {
		background: var(--app-primary);
		box-shadow: var(--app-shadow-sm);
		color: var(--app-primary-text);
		font-weight: 700;
	}

	.list-head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 12px;
		padding: 16px 22px 8px;
	}

	.list-head h2 {
		margin: 0;
		color: var(--app-text);
		font-family: var(--font-serif);
		font-size: 1.35rem;
		font-weight: 700;
		letter-spacing: -0.01em;
		line-height: 1.25;
	}

	.result-count {
		margin: 0;
		color: var(--app-muted-strong);
		font-size: 12.5px;
		white-space: nowrap;
	}

	.invoice-list {
		margin: 0;
		padding: 4px 10px 12px;
		list-style: none;
	}

	.invoice-list li + li {
		border-top: 1px solid var(--app-border);
	}

	.invoice-row {
		display: grid;
		grid-template-columns:
			40px minmax(0, 1.3fr) minmax(0, 1.1fr) 112px 132px
			auto;
		align-items: center;
		gap: 14px;
		padding: 13px 12px;
		border-radius: 12px;
		color: inherit;
		text-decoration: none;
		transition: background-color 0.15s ease;
	}

	a.invoice-row:hover {
		background: var(--app-surface-soft);
	}

	a.invoice-row:hover .invoice-number {
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	.doc-icon {
		display: grid;
		place-items: center;
		width: 40px;
		height: 40px;
		border-radius: 11px;
		background: var(--app-gold-soft);
		color: var(--app-gold-ink);
	}

	.issued-row .doc-icon {
		background: var(--app-info-bg);
		color: var(--app-link);
	}

	.voided-row .doc-icon {
		background: var(--app-danger-bg);
		color: var(--app-danger-text);
	}

	.identity,
	.client {
		display: grid;
		gap: 2px;
		min-width: 0;
	}

	.invoice-number {
		color: var(--app-text);
		font-size: 14px;
		font-weight: 700;
		line-height: 1.35;
		overflow-wrap: anywhere;
	}

	.status-label,
	.company {
		color: var(--app-muted-strong);
		font-size: 12px;
		line-height: 1.45;
		overflow-wrap: anywhere;
	}

	.client-name {
		color: var(--app-ink);
		font-size: 13px;
		font-weight: 600;
		line-height: 1.4;
		overflow-wrap: anywhere;
	}

	.date {
		color: var(--app-muted-strong);
		font-size: 12.5px;
		line-height: 1.45;
		white-space: nowrap;
	}

	.total {
		color: var(--app-text);
		font-size: 13px;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		text-align: right;
		white-space: nowrap;
	}

	.row-meta {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		gap: 12px;
	}

	.status-badge {
		display: inline-flex;
		align-items: center;
		padding: 4px 9px;
		border: 1px solid var(--app-success-border);
		border-radius: 999px;
		background: var(--app-success-bg);
		color: var(--app-success-text);
		font-size: 11px;
		font-weight: 700;
		white-space: nowrap;
	}

	.status-badge.draft {
		border-color: var(--app-gold-border);
		background: var(--app-gold-soft);
		color: var(--app-gold-ink);
	}

	.status-badge.voided {
		border-color: var(--app-danger-border);
		background: var(--app-danger-bg);
		color: var(--app-danger-text);
	}

	.edit-label {
		color: var(--app-link);
		font-size: 12.5px;
		font-weight: 600;
		text-decoration: underline;
		text-underline-offset: 3px;
		white-space: nowrap;
	}

	.empty-state {
		padding: 34px 24px 42px;
		text-align: center;
	}

	.empty-title {
		margin: 0 auto 6px;
		color: var(--app-text);
		font-family: var(--font-serif);
		font-size: 1.4rem;
		font-weight: 700;
		line-height: 1.25;
	}

	.empty-state p {
		max-width: 44ch;
		margin: 0 auto;
		color: var(--app-muted-strong);
		font-size: 13.5px;
		line-height: 1.6;
	}

	.empty-state .secondary-link {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		margin-top: 16px;
		padding: 4px 2px;
		color: var(--app-link);
		font-size: 13px;
		font-weight: 600;
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	.visually-hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: -1px;
		padding: 0;
		overflow: hidden;
		clip-path: inset(50%);
		border: 0;
		white-space: nowrap;
	}

	@media (max-width: 1100px) {
		.invoice-row {
			grid-template-columns: 40px minmax(0, 1fr) auto;
			align-items: start;
			row-gap: 6px;
		}

		.doc-icon {
			grid-column: 1;
			grid-row: 1;
		}

		.identity {
			grid-column: 2;
			grid-row: 1;
		}

		.row-meta {
			grid-column: 3;
			grid-row: 1;
			align-self: center;
		}

		.client {
			grid-column: 2;
			grid-row: 2;
		}

		.date {
			grid-column: 2;
			grid-row: 3;
		}

		.total {
			grid-column: 3;
			grid-row: 2;
			align-self: start;
		}
	}

	@media (max-width: 560px) {
		.panel-toolbar {
			padding: 16px;
		}

		.search {
			flex-basis: 100%;
		}

		.status-tabs {
			width: 100%;
		}

		.status-tabs a {
			flex: 1;
		}

		.list-head {
			padding: 14px 16px 6px;
		}

		.invoice-list {
			padding: 4px 6px 10px;
		}

		.invoice-row {
			gap: 6px 10px;
			padding: 12px 10px;
		}

		.doc-icon {
			width: 36px;
			height: 36px;
		}
	}
</style>
