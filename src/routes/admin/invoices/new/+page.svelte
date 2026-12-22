<script lang="ts">
	import { resolve } from '$app/paths';
	import InvoiceForm from '#lib/components/InvoiceForm.svelte';
	import type { InvoiceFormErrors } from '../../../../lib/invoices';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	const emptyErrors: InvoiceFormErrors = {};
	const values = $derived(form?.values ?? data.values);
	const errors = $derived(form?.errors ?? emptyErrors);

	const invoicesHref = resolve('/admin/invoices');
	const newClientHref = resolve('/admin/clients/new');
	const clientsHref = resolve('/admin/clients');
</script>

<svelte:head>
	<title>New invoice · Invoice Manager</title>
</svelte:head>

<div class="page">
	<header class="page-head">
		<div>
			<p class="kicker">Invoices</p>
			<h1 id="invoice-form-title">New invoice</h1>
			<p class="lede">
				Start a draft with line items, tax, and optional payment details. It stays unnumbered and
				editable until you issue it.
			</p>
		</div>
		<a class="back-link" href={invoicesHref}>Back to invoices</a>
	</header>

	{#if data.clients.length === 0}
		<section class="empty-card" aria-labelledby="no-clients-title">
			<p class="panel-kicker">No active clients</p>
			<h2 id="no-clients-title">Add a client before creating an invoice</h2>
			<p>
				Every invoice belongs to an active client. Add a new client, or restore an archived client,
				then come back to start a draft.
			</p>
			<div class="empty-actions">
				<a class="primary-button" href={newClientHref}>New client</a>
				<a class="secondary-link" href={clientsHref}>View clients</a>
			</div>
		</section>
	{:else}
		<InvoiceForm
			{values}
			{errors}
			clients={data.clients}
			message={form?.message ?? ''}
			success={form?.success ?? false}
			submitLabel="Create draft"
		/>
	{/if}
</div>

<style>
	.page {
		display: grid;
		gap: 24px;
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

	.back-link {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		padding: 4px 2px;
		color: var(--app-link);
		font-size: 13px;
		font-weight: 600;
		text-decoration: underline;
		text-underline-offset: 3px;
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

	.empty-card {
		padding: clamp(24px, 4vw, 38px);
		border: 1px solid var(--app-border);
		border-radius: 18px;
		background: var(--app-surface);
		box-shadow: var(--app-shadow-md);
	}

	.panel-kicker {
		margin: 0 0 8px;
		color: var(--app-gold-ink);
		font-size: 10.5px;
		font-weight: 700;
		letter-spacing: 0.15em;
		text-transform: uppercase;
	}

	.empty-card h2 {
		margin: 0;
		color: var(--app-text);
		font-family: var(--font-serif);
		font-size: clamp(1.5rem, 3vw, 1.9rem);
		font-weight: 700;
		letter-spacing: -0.02em;
		line-height: 1.2;
	}

	.empty-card p {
		max-width: 58ch;
		margin: 12px 0 0;
		color: var(--app-muted-strong);
		font-size: 14px;
		line-height: 1.65;
	}

	.empty-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px 20px;
		margin-top: 22px;
	}

	.primary-button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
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
	}

	.primary-button:hover {
		border-color: var(--app-primary-hover);
		background: var(--app-primary-hover);
	}

	.secondary-link {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		padding: 4px 2px;
		color: var(--app-link);
		font-size: 13px;
		font-weight: 600;
		text-decoration: underline;
		text-underline-offset: 3px;
	}
</style>
