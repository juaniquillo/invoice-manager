<script lang="ts">
	import { resolve } from '$app/paths';
	import { tick } from 'svelte';
	import InvoiceForm from '#lib/components/InvoiceForm.svelte';
	import type { InvoiceFormErrors } from '../../../../../lib/invoices';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	const emptyErrors: InvoiceFormErrors = {};
	const values = $derived(form?.values ?? data.values);
	const errors = $derived(form?.errors ?? emptyErrors);
	const invoicesHref = resolve('/admin/invoices');
	const settingsHref = resolve('/admin/settings');

	let issueConfirmOpen = $state(false);
	let issueSummary: HTMLElement | undefined = $state();

	async function cancelIssue() {
		issueConfirmOpen = false;
		await tick();
		issueSummary?.focus();
	}
</script>

<svelte:head>
	<title>Edit draft · Invoice Manager</title>
</svelte:head>

<div class="page">
	<header class="page-head">
		<div>
			<p class="kicker">Invoices</p>
			<div class="title-row">
				<h1 id="invoice-form-title">Edit draft</h1>
				<span class="status-badge">Draft</span>
			</div>
			<p class="lede">
				Editing the draft for <strong>{data.invoice.clientName}</strong>. Drafts stay unnumbered and
				editable until you issue them.
			</p>
		</div>
		<a class="back-link" href={invoicesHref}>Back to invoices</a>
	</header>

	{#if data.notice && !form?.success}
		<p class="notice" class:warning={data.notice.tone === 'warning'} role="status">
			{data.notice.text}
		</p>
	{/if}

	<InvoiceForm
		{values}
		{errors}
		clients={data.clients}
		message={form?.message ?? ''}
		success={form?.success ?? false}
		submitLabel="Save draft"
	/>

	<section class="issue-card" aria-labelledby="issue-invoice-title">
		<p class="issue-kicker">Finalize</p>
		<h2 id="issue-invoice-title">Issue invoice</h2>

		{#if data.businessProfileReady}
			<div class="issue-warning" role="note">
				<p>
					<strong>Permanent action:</strong> Issuing assigns the next number in the
					<strong>{data.invoicePrefix}-{data.issueYear}-###</strong> sequence and locks this draft immediately.
					Afterward it cannot be edited, saved, deleted, or issued again.
				</p>
			</div>
			<p class="issue-note">
				Only saved values are issued. Save the draft first if you changed anything above. If you
				find a mistake after issuing, you can void it and create a replacement draft, but the
				original number stays used.
			</p>

			<details class="issue-confirm" bind:open={issueConfirmOpen}>
				<summary class="issue-summary" bind:this={issueSummary}>Review and issue invoice…</summary>
				<div class="confirm-panel">
					<p class="confirm-title" id="issue-confirm-title">Confirm issuing</p>
					<p>
						This assigns the next number in the
						<strong>{data.invoicePrefix}-{data.issueYear}-###</strong> sequence, freezes the saved values,
						and locks the invoice. This cannot be undone.
					</p>
					<p class="confirm-note">
						After issuing, the only correction path is voiding it and creating a replacement draft
						under a new number. The original number stays used.
					</p>
					<form method="POST" action="?/issue" aria-labelledby="issue-confirm-title">
						<input type="hidden" name="confirmIssue" value="yes" />
						<div class="confirm-actions">
							<button type="submit" class="issue-button">Yes, issue and lock invoice</button>
							<button type="button" class="cancel-issue-button" onclick={cancelIssue}>
								Cancel
							</button>
						</div>
					</form>
				</div>
			</details>
		{:else}
			<p>
				Your business profile still uses placeholder issuer details. Add your business name in
				Settings before issuing an invoice so the final document shows the right “From” details.
			</p>
			<div class="issue-actions">
				<button type="button" class="issue-button" disabled>Issue and lock invoice</button>
				<a class="settings-link" href={settingsHref}>Complete business profile in Settings</a>
			</div>
		{/if}
	</section>

	<section class="delete-card" aria-labelledby="delete-draft-title">
		<p class="panel-kicker">Danger zone</p>
		<h2 id="delete-draft-title">Delete draft</h2>
		<p>
			Permanently delete this draft and all of its line items. This cannot be undone. Issued
			invoices are locked and cannot be deleted here.
		</p>
		<form method="POST" action="?/delete" aria-labelledby="delete-draft-title">
			<button type="submit" class="delete-button">Delete draft permanently</button>
		</form>
	</section>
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
		border: 1px solid var(--app-gold-border);
		border-radius: 999px;
		background: var(--app-gold-soft);
		color: var(--app-gold-ink);
		font-size: 11.5px;
		font-weight: 700;
		white-space: nowrap;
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

	.notice {
		max-width: 46rem;
		margin: 0;
		padding: 11px 14px;
		border: 1px solid var(--app-success-border);
		border-radius: 10px;
		background: var(--app-success-bg);
		color: var(--app-success-text);
		font-size: 13.5px;
		font-weight: 600;
		line-height: 1.5;
	}

	.notice.warning {
		border-color: var(--app-warning-border);
		background: var(--app-warning-bg);
		color: var(--app-warning-text);
	}

	.issue-card {
		padding: clamp(22px, 3.5vw, 30px);
		border: 1px solid var(--app-gold-border);
		border-radius: 16px;
		background: var(--app-surface-glass);
	}

	.issue-kicker {
		margin: 0 0 8px;
		color: var(--app-gold-ink);
		font-size: 10.5px;
		font-weight: 700;
		letter-spacing: 0.15em;
		text-transform: uppercase;
	}

	.issue-card h2 {
		margin: 0;
		color: var(--app-text);
		font-family: var(--font-serif);
		font-size: 1.35rem;
		font-weight: 700;
		letter-spacing: -0.015em;
		line-height: 1.25;
	}

	.issue-card p {
		max-width: 66ch;
		margin: 10px 0 0;
		color: var(--app-muted-strong);
		font-size: 13.5px;
		line-height: 1.65;
	}

	.issue-card p strong {
		color: var(--app-text);
		font-weight: 700;
		white-space: nowrap;
	}

	.issue-card .issue-note {
		margin-top: 8px;
		color: var(--app-muted);
		font-size: 12.5px;
	}

	.issue-warning {
		margin-top: 14px;
		padding: 12px 14px;
		border: 1px solid var(--app-warning-border);
		border-radius: 10px;
		background: var(--app-warning-bg);
	}

	.issue-card .issue-warning p {
		max-width: none;
		margin: 0;
		color: var(--app-warning-text);
		font-size: 13px;
		line-height: 1.55;
	}

	.issue-card .issue-warning strong {
		color: var(--app-warning-text);
		white-space: normal;
	}

	.issue-confirm {
		margin-top: 16px;
	}

	.issue-summary {
		display: inline-flex;
		align-items: center;
		gap: 9px;
		min-height: 44px;
		padding: 10px 16px;
		border: 1px solid var(--app-primary-border);
		border-radius: 10px;
		background: var(--app-primary);
		box-shadow: var(--app-shadow-sm);
		color: var(--app-primary-text);
		font-size: 13px;
		font-weight: 700;
		list-style: none;
		cursor: pointer;
		user-select: none;
	}

	.issue-summary::-webkit-details-marker {
		display: none;
	}

	.issue-summary::after {
		content: '+';
		font-size: 15px;
		font-weight: 700;
		line-height: 1;
	}

	.issue-confirm[open] .issue-summary::after {
		content: '−';
	}

	.issue-confirm[open] .issue-summary {
		background: var(--app-primary-hover);
	}

	.confirm-panel {
		margin-top: 12px;
		padding: 16px 18px;
		border: 1px solid var(--app-danger-border);
		border-radius: 12px;
		background: var(--app-danger-bg);
	}

	.issue-card .confirm-panel p {
		max-width: 68ch;
		margin: 0;
		color: var(--app-danger-text);
		font-size: 13px;
		line-height: 1.6;
	}

	.issue-card .confirm-panel .confirm-title {
		margin-bottom: 6px;
		color: var(--app-danger-text);
		font-family: var(--font-serif);
		font-size: 1.15rem;
		font-weight: 700;
		letter-spacing: -0.01em;
		line-height: 1.25;
	}

	.issue-card .confirm-panel .confirm-note {
		margin-top: 8px;
		color: var(--app-danger-text);
		font-size: 12.5px;
	}

	.confirm-panel form {
		margin-top: 14px;
	}

	.confirm-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px 16px;
	}

	.cancel-issue-button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-height: 44px;
		padding: 10px 16px;
		border: 1px solid var(--app-danger-border);
		border-radius: 10px;
		background: var(--app-surface);
		color: var(--app-danger-text);
		font: inherit;
		font-size: 13px;
		font-weight: 700;
		cursor: pointer;
		transition:
			background-color 0.15s ease,
			border-color 0.15s ease;
	}

	.cancel-issue-button:hover {
		border-color: var(--app-danger-text);
		background: var(--app-danger-bg);
	}

	.issue-card form,
	.issue-actions {
		margin-top: 18px;
	}

	.issue-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px 18px;
	}

	.issue-button {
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
		font: inherit;
		font-size: 13px;
		font-weight: 700;
		cursor: pointer;
		transition:
			background-color 0.15s ease,
			border-color 0.15s ease;
	}

	.issue-button:hover:not(:disabled) {
		border-color: var(--app-primary-hover);
		background: var(--app-primary-hover);
	}

	.issue-button:disabled {
		box-shadow: none;
		opacity: 0.55;
		cursor: not-allowed;
	}

	.settings-link {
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

	.delete-card {
		padding: clamp(22px, 3.5vw, 30px);
		border: 1px solid var(--app-danger-border);
		border-radius: 16px;
		background: var(--app-surface-glass);
	}

	.panel-kicker {
		margin: 0 0 8px;
		color: var(--app-danger-text);
		font-size: 10.5px;
		font-weight: 700;
		letter-spacing: 0.15em;
		text-transform: uppercase;
	}

	.delete-card h2 {
		margin: 0;
		color: var(--app-text);
		font-family: var(--font-serif);
		font-size: 1.35rem;
		font-weight: 700;
		letter-spacing: -0.015em;
		line-height: 1.25;
	}

	.delete-card p {
		max-width: 62ch;
		margin: 10px 0 0;
		color: var(--app-muted-strong);
		font-size: 13.5px;
		line-height: 1.65;
	}

	.delete-card form {
		margin-top: 18px;
	}

	.delete-button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-height: 44px;
		padding: 10px 16px;
		border: 1px solid var(--app-danger-text);
		border-radius: 10px;
		background: var(--app-surface);
		color: var(--app-danger-text);
		font: inherit;
		font-size: 13px;
		font-weight: 700;
		cursor: pointer;
		transition:
			background-color 0.15s ease,
			border-color 0.15s ease;
	}

	.delete-button:hover {
		border-color: var(--app-danger-text);
		background: var(--app-danger-bg);
	}
</style>
