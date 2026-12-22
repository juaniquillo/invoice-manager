<script lang="ts">
	import { resolve } from '$app/paths';
	import InvoiceDocument from '#lib/components/InvoiceDocument.svelte';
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

	<div class="document-wrap" class:voided={data.voided}>
		<InvoiceDocument invoice={data.document} />
		{#if data.voided}
			<div class="void-overlay" aria-hidden="true">
				<span>{voidWatermark}</span>
			</div>
		{/if}
	</div>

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
		color: var(--gold-ink);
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
		color: var(--navy);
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
		border: 1px solid #abefc6;
		border-radius: 999px;
		background: #ecfdf3;
		color: #067647;
		font-size: 11.5px;
		font-weight: 700;
		white-space: nowrap;
	}

	.status-badge.voided {
		border-color: #fecdca;
		background: #fef3f2;
		color: #b42318;
	}

	.lede {
		margin: 14px 0 0;
		color: var(--muted-strong);
		font-size: 15px;
		line-height: 1.65;
		text-wrap: pretty;
	}

	.lede strong {
		color: var(--navy);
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
		border: 1px solid var(--navy);
		border-radius: 10px;
		background: var(--white);
		color: var(--navy);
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
		border-color: #1b2e55;
		background: var(--soft);
	}

	.download-button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		min-height: 44px;
		padding: 10px 16px;
		border: 1px solid var(--navy);
		border-radius: 10px;
		background: var(--navy);
		box-shadow: 0 8px 18px rgb(20 33 61 / 15%);
		color: var(--white);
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
		border-color: #1b2e55;
		background: #1b2e55;
	}

	.back-link {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		padding: 4px 2px;
		color: var(--navy-soft);
		font-size: 13px;
		font-weight: 600;
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	.print-hint {
		max-width: 52rem;
		margin: -4px 0 0;
		color: var(--muted-strong);
		font-size: 12.5px;
		line-height: 1.5;
	}

	.print-hint strong {
		color: var(--navy);
		font-weight: 700;
	}

	.notice {
		margin: 0;
		padding: 11px 14px;
		border: 1px solid #b2ccff;
		border-radius: 10px;
		background: #eff4ff;
		color: #1849a9;
		font-size: 13.5px;
		font-weight: 600;
		line-height: 1.5;
	}

	.notice.success {
		border-color: #abefc6;
		background: #ecfdf3;
		color: #067647;
	}

	.notice.warning {
		border-color: #fedf89;
		background: #fffaeb;
		color: #b54708;
	}

	.void-reason {
		margin: 0;
		padding: 11px 14px;
		border: 1px solid #fecdca;
		border-radius: 10px;
		background: #fef3f2;
		color: #912018;
		font-size: 13px;
		line-height: 1.5;
	}

	.void-reason strong {
		font-weight: 700;
	}

	.document-wrap {
		position: relative;
		width: 100%;
	}

	.void-overlay {
		position: absolute;
		z-index: 2;
		inset: 0;
		display: grid;
		place-items: center;
		overflow: hidden;
		pointer-events: none;
		-webkit-print-color-adjust: exact;
		print-color-adjust: exact;
	}

	.void-overlay span {
		padding: 0.04em 0.22em 0.1em;
		border: 8px solid rgb(180 35 24 / 42%);
		border-radius: 14px;
		color: rgb(180 35 24 / 34%);
		font-family: var(--font-sans);
		font-size: clamp(4rem, 18vw, 10rem);
		font-weight: 900;
		letter-spacing: 0.14em;
		line-height: 1;
		white-space: nowrap;
		transform: rotate(-24deg);
	}

	.void-card {
		padding: clamp(22px, 3.5vw, 30px);
		border: 1px solid #f2b8b5;
		border-radius: 16px;
		background: rgb(255 255 255 / 72%);
	}

	.void-kicker {
		margin: 0 0 8px;
		color: #912018;
		font-size: 10.5px;
		font-weight: 700;
		letter-spacing: 0.15em;
		text-transform: uppercase;
	}

	.void-card h2 {
		margin: 0;
		color: var(--navy);
		font-family: var(--font-serif);
		font-size: 1.35rem;
		font-weight: 700;
		letter-spacing: -0.015em;
		line-height: 1.25;
	}

	.void-card p {
		max-width: 68ch;
		margin: 10px 0 0;
		color: var(--muted-strong);
		font-size: 13.5px;
		line-height: 1.65;
	}

	.void-card p strong {
		color: var(--navy);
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
		color: var(--navy);
		font-size: 12.5px;
		font-weight: 600;
	}

	.void-field input {
		width: 100%;
		min-height: 44px;
		padding: 9px 12px;
		border: 1px solid #7d8a9e;
		border-radius: 10px;
		background: var(--white);
		color: var(--ink);
		font: inherit;
		font-size: 0.95rem;
		line-height: 1.4;
	}

	.void-field input:hover {
		border-color: #5f6e86;
	}

	.void-field input:focus {
		border-color: var(--navy);
	}

	.void-field input::placeholder {
		color: #7d8799;
	}

	.void-button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-height: 44px;
		padding: 10px 16px;
		border: 1px solid #d92d20;
		border-radius: 10px;
		background: var(--white);
		color: #912018;
		font: inherit;
		font-size: 13px;
		font-weight: 700;
		cursor: pointer;
		transition:
			background-color 0.15s ease,
			border-color 0.15s ease;
	}

	.void-button:hover {
		border-color: #b42318;
		background: #fef3f2;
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
			color: #912018;
			font-size: 12px;
		}
	}
</style>
