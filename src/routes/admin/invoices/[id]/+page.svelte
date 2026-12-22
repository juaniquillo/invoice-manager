<script lang="ts">
	import { resolve } from '$app/paths';
	import InvoicePreview from '#lib/components/InvoicePreview.svelte';
	import { INVOICE_LIMITS, getInvoiceLabels } from '../../../../lib/invoices';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const invoicesHref = resolve('/admin/invoices');
	const voidWatermark = $derived(getInvoiceLabels(data.document.language).voidWatermark);
</script>

<svelte:head>
	<title
		>{data.voided ? 'Voided invoice' : 'Invoice'} {data.document.number} · Invoice Manager</title
	>
</svelte:head>

<div class="page">
	<header class="screen-head">
		<div class="head-main">
			<p class="kicker">Invoices</p>
			<div class="title-row">
				<h1>{data.voided ? 'Voided invoice' : 'Issued invoice'}</h1>
				<span class="status-badge" class:voided={data.voided}>
					{data.voided ? 'Voided' : 'Issued'}
				</span>
			</div>
			<p class="lede">
				{#if data.voided}
					<strong>{data.document.number}</strong> is voided and kept for records. Its number stays used;
					create a replacement draft to issue a valid invoice.
				{:else}
					<strong>{data.document.number}</strong> is locked. Preview it below, then download a PDF copy
					whenever you need it.
				{/if}
			</p>
		</div>

		<div class="header-actions">
			<button type="button" class="download-button" onclick={() => window.print()}>
				<svg
					aria-hidden="true"
					viewBox="0 0 24 24"
					width="17"
					height="17"
					fill="none"
					stroke="currentColor"
					stroke-width="1.8"
					stroke-linecap="round"
					stroke-linejoin="round"
				>
					<path d="M12 3v12" />
					<path d="m7 10 5 5 5-5" />
					<path d="M5 21h14" />
				</svg>
				{data.voided ? 'Download voided copy' : 'Download PDF'}
			</button>
			{#if data.voided}
				<form method="POST" action="?/duplicate" class="duplicate-form">
					<button type="submit" class="replace-button">Create replacement draft</button>
				</form>
			{/if}
			<a class="back-link" href={invoicesHref}>Back to invoices</a>
		</div>
	</header>

	<p class="print-hint">
		{#if data.voided}
			In your browser’s print dialog, choose <strong>Save as PDF</strong> to keep a marked voided copy.
		{:else}
			In your browser’s print dialog, choose <strong>Save as PDF</strong> as the destination.
		{/if}
	</p>

	{#if data.notice}
		<p
			class="notice"
			class:success={data.notice.tone === 'success'}
			class:warning={data.notice.tone === 'warning'}
			role="status"
		>
			{data.notice.text}
		</p>
	{/if}

	{#if data.voided && data.voidReason}
		<p class="void-reason"><strong>Void reason:</strong> {data.voidReason}</p>
	{/if}

	<InvoicePreview
		invoice={data.document}
		watermark={data.voided ? voidWatermark : null}
		watermarkKind="void"
	/>

	{#if !data.voided}
		<section class="void-card" aria-labelledby="void-invoice-title">
			<p class="void-kicker">Mistake or cancellation?</p>
			<h2 id="void-invoice-title">Void this invoice</h2>
			<p>
				Voiding keeps <strong>{data.document.number}</strong> and all of its saved details permanently,
				but marks it as not valid for payment. It cannot be undone. After voiding, you can create a replacement
				draft.
			</p>
			<form method="POST" action="?/void" class="void-form" aria-labelledby="void-invoice-title">
				<div class="void-field">
					<label for="voidReason">Reason (optional)</label>
					<input
						id="voidReason"
						name="voidReason"
						type="text"
						maxlength={INVOICE_LIMITS.voidReason}
						placeholder="e.g. Issued by mistake"
					/>
				</div>
				<button type="submit" class="void-button">Void invoice</button>
			</form>
		</section>
	{/if}
</div>

<style>
	.page {
		display: grid;
		gap: 18px;
		width: 100%;
		max-width: 900px;
		margin: 0 auto;
	}

	.screen-head {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		justify-content: space-between;
		gap: 18px 24px;
	}

	.head-main {
		max-width: 40rem;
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

	.status-badge.voided {
		border-color: var(--app-danger-border);
		background: var(--app-danger-bg);
		color: var(--app-danger-text);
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

	.header-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 10px 18px;
	}

	.duplicate-form {
		margin: 0;
	}

	.replace-button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-height: 44px;
		padding: 10px 16px;
		border: 1px solid var(--app-primary-border);
		border-radius: 10px;
		background: var(--app-surface);
		color: var(--app-text);
		font: inherit;
		font-size: 13px;
		font-weight: 700;
		cursor: pointer;
		white-space: nowrap;
		transition:
			background-color 0.15s ease,
			border-color 0.15s ease;
	}

	.replace-button:hover {
		border-color: var(--app-primary-hover);
		background: var(--app-surface-soft);
	}

	.download-button {
		display: inline-flex;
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
		font: inherit;
		font-size: 13px;
		font-weight: 700;
		cursor: pointer;
		white-space: nowrap;
		transition:
			background-color 0.15s ease,
			border-color 0.15s ease;
	}

	.download-button:hover {
		border-color: var(--app-primary-hover);
		background: var(--app-primary-hover);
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

	.print-hint {
		max-width: 52rem;
		margin: -4px 0 0;
		color: var(--app-muted-strong);
		font-size: 12.5px;
		line-height: 1.5;
	}

	.print-hint strong {
		color: var(--app-text);
		font-weight: 700;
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

	.notice.success {
		border-color: var(--app-success-border);
		background: var(--app-success-bg);
		color: var(--app-success-text);
	}

	.notice.warning {
		border-color: var(--app-warning-border);
		background: var(--app-warning-bg);
		color: var(--app-warning-text);
	}

	.void-reason {
		margin: 0;
		padding: 11px 14px;
		border: 1px solid var(--app-danger-border);
		border-radius: 10px;
		background: var(--app-danger-bg);
		color: var(--app-danger-text);
		font-size: 13px;
		line-height: 1.5;
	}

	.void-reason strong {
		font-weight: 700;
	}

	.void-card {
		padding: clamp(22px, 3.5vw, 30px);
		border: 1px solid var(--app-danger-border);
		border-radius: 16px;
		background: var(--app-surface-glass);
	}

	.void-kicker {
		margin: 0 0 8px;
		color: var(--app-danger-text);
		font-size: 10.5px;
		font-weight: 700;
		letter-spacing: 0.15em;
		text-transform: uppercase;
	}

	.void-card h2 {
		margin: 0;
		color: var(--app-text);
		font-family: var(--font-serif);
		font-size: 1.35rem;
		font-weight: 700;
		letter-spacing: -0.015em;
		line-height: 1.25;
	}

	.void-card p {
		max-width: 68ch;
		margin: 10px 0 0;
		color: var(--app-muted-strong);
		font-size: 13.5px;
		line-height: 1.65;
	}

	.void-card p strong {
		color: var(--app-text);
		font-weight: 700;
	}

	.void-form {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: 12px 14px;
		margin-top: 18px;
	}

	.void-field {
		display: grid;
		flex: 1 1 16rem;
		gap: 6px;
		max-width: 32rem;
		min-width: 0;
	}

	.void-field label {
		color: var(--app-text);
		font-size: 12.5px;
		font-weight: 600;
	}

	.void-field input {
		width: 100%;
		min-height: 44px;
		padding: 9px 12px;
		border: 1px solid var(--app-border-strong);
		border-radius: 10px;
		background: var(--app-surface);
		color: var(--app-ink);
		font: inherit;
		font-size: 0.95rem;
		line-height: 1.4;
	}

	.void-field input:hover {
		border-color: var(--app-border-hover);
	}

	.void-field input:focus {
		border-color: var(--app-primary);
	}

	.void-field input::placeholder {
		color: var(--app-placeholder);
	}

	.void-button {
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

	.void-button:hover {
		border-color: var(--app-danger-text);
		background: var(--app-danger-bg);
	}

	@media (max-width: 700px) {
		.void-field {
			flex-basis: 100%;
			max-width: none;
		}
	}

	@media print {
		@page {
			size: Letter;
			margin: 0.5in;
		}

		:global(html),
		:global(body) {
			background: #fff !important;
		}

		:global(.admin-shell) {
			display: block !important;
			min-height: 0 !important;
			background: none !important;
		}

		:global(.sidebar) {
			display: none !important;
		}

		:global(.admin-main) {
			padding: 0 !important;
		}

		:global(.admin-content) {
			max-width: none !important;
		}

		.page {
			display: block;
			max-width: none;
			margin: 0;
		}

		.screen-head,
		.print-hint,
		.notice,
		.void-card {
			display: none !important;
		}

		.void-reason {
			margin: 0 0 10px;
			padding: 0;
			border: 0;
			background: none;
			color: var(--app-danger-text);
			font-size: 12px;
		}
	}
</style>
