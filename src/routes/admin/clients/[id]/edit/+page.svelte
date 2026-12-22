<script lang="ts">
	import ClientForm from '#lib/components/ClientForm.svelte';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	const emptyErrors: Partial<Record<'name' | 'company' | 'address' | 'email', string>> = {};
	const values = $derived(form?.values ?? data.values);
	const errors = $derived(form?.errors ?? emptyErrors);

	const invoiceNote = $derived(
		data.client.invoiceCount === 0
			? 'No invoices are linked to this client yet.'
			: data.client.invoiceCount === 1
				? '1 invoice is linked to this client.'
				: `${data.client.invoiceCount} invoices are linked to this client.`
	);
</script>

<svelte:head>
	<title>Edit client · Invoice Manager</title>
</svelte:head>

<div class="page">
	<header class="page-head">
		<p class="kicker">Clients</p>
		<div class="title-row">
			<h1 id="client-form-title">Edit client</h1>
			<span class="status-badge" class:archived={data.client.archived}>
				{data.client.archived ? 'Archived' : 'Active'}
			</span>
		</div>
		<p class="lede">
			Update contact details for <strong>{data.values.name}</strong>. Changes apply to future
			invoices; issued invoices keep their frozen snapshots.
		</p>
	</header>

	<ClientForm {values} {errors} message={form?.message ?? ''} submitLabel="Save changes" />

	<section class="archive-card" aria-labelledby="archive-title">
		<h2 id="archive-title">
			{data.client.archived ? 'Archived client' : 'Archive client'}
		</h2>

		{#if data.client.archived}
			<p>
				This client is archived and hidden from the active list. Restore it to make it active again.
				Its invoice history is kept intact.
			</p>
			<p class="linked-note">{invoiceNote}</p>
			<form method="POST" action="?/restore" aria-labelledby="archive-title">
				<button type="submit" class="restore-button">Restore client</button>
			</form>
		{:else}
			<p>
				Archiving hides this client from the active list. Existing invoices and history are kept,
				and you can restore the client at any time.
			</p>
			<p class="linked-note">{invoiceNote}</p>
			<form method="POST" action="?/archive" aria-labelledby="archive-title">
				<button type="submit" class="archive-button">Archive client</button>
			</form>
		{/if}
	</section>
</div>

<style>
	.page {
		display: grid;
		gap: 24px;
		max-width: 820px;
	}

	.page-head {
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

	.title-row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 10px 14px;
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

	.status-badge {
		display: inline-flex;
		align-items: center;
		padding: 5px 10px;
		border: 1px solid var(--app-success-border);
		border-radius: 999px;
		background: var(--app-success-bg);
		color: var(--app-success-text);
		font-size: 11.5px;
		font-weight: 700;
		white-space: nowrap;
	}

	.status-badge.archived {
		border-color: var(--app-border-strong);
		background: var(--app-surface-soft);
		color: var(--app-muted-strong);
	}

	.lede {
		margin: 14px 0 0;
		color: var(--app-muted-strong);
		font-size: 15px;
		line-height: 1.65;
		text-wrap: pretty;
	}

	.lede strong {
		color: var(--app-text);
		font-weight: 700;
		overflow-wrap: anywhere;
	}

	.archive-card {
		padding: clamp(22px, 3.5vw, 30px);
		border: 1px solid var(--app-border);
		border-radius: 16px;
		background: var(--app-surface-glass);
	}

	.archive-card h2 {
		margin: 0;
		color: var(--app-text);
		font-family: var(--font-serif);
		font-size: 1.35rem;
		font-weight: 700;
		letter-spacing: -0.015em;
		line-height: 1.25;
	}

	.archive-card p {
		max-width: 62ch;
		margin: 10px 0 0;
		color: var(--app-muted-strong);
		font-size: 13.5px;
		line-height: 1.65;
	}

	.archive-card .linked-note {
		color: var(--app-link);
		font-weight: 600;
	}

	.archive-card form {
		margin-top: 18px;
	}

	.archive-button,
	.restore-button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-height: 44px;
		padding: 10px 16px;
		border-radius: 10px;
		font: inherit;
		font-size: 13px;
		font-weight: 700;
		cursor: pointer;
		transition:
			background-color 0.15s ease,
			border-color 0.15s ease;
	}

	.archive-button {
		border: 1px solid var(--app-danger-text);
		background: var(--app-surface);
		color: var(--app-danger-text);
	}

	.archive-button:hover {
		border-color: var(--app-danger-text);
		background: var(--app-danger-bg);
	}

	.restore-button {
		border: 1px solid var(--app-primary-border);
		background: var(--app-primary);
		box-shadow: var(--app-shadow-sm);
		color: var(--app-primary-text);
	}

	.restore-button:hover {
		border-color: var(--app-primary-hover);
		background: var(--app-primary-hover);
	}
</style>
