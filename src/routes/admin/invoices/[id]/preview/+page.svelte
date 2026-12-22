<script lang="ts">
	import { resolve } from '$app/paths';
	import InvoicePreview from '#lib/components/InvoicePreview.svelte';
	import { getInvoiceLabels } from '../../../../../lib/invoices';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const invoicesHref = resolve('/admin/invoices');
	const editHref = $derived(resolve('/admin/invoices/[id]/edit', { id: String(data.invoiceId) }));
	const draftWatermark = $derived(getInvoiceLabels(data.document.language).draftWatermark);
</script>

<svelte:head>
	<title>Draft preview · Invoice Manager</title>
</svelte:head>

<div class="page">
	<header class="screen-head">
		<div class="head-main">
			<p class="kicker">Invoices</p>
			<div class="title-row">
				<h1>Draft preview</h1>
				<span class="status-badge">Draft</span>
			</div>
			<p class="lede">
				<strong>{data.clientName}</strong> · This is a saved preview. The draft stays unnumbered and editable
				until you issue it.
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
				Download draft PDF
			</button>
			<a class="edit-button" href={editHref}>Edit draft</a>
			<a class="back-link" href={invoicesHref}>Back to invoices</a>
		</div>
	</header>

	<p class="print-hint">
		In your browser’s print dialog, choose <strong>Save as PDF</strong> to keep a marked draft copy. The
		draft watermark is included.
	</p>

	<InvoicePreview invoice={data.document} watermark={draftWatermark} watermarkKind="draft" />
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

	.header-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 10px 18px;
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

	.edit-button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-height: 44px;
		padding: 10px 16px;
		border: 1px solid var(--app-primary-border);
		border-radius: 10px;
		background: var(--app-surface);
		color: var(--app-text);
		font-size: 13px;
		font-weight: 700;
		text-decoration: none;
		white-space: nowrap;
		transition:
			background-color 0.15s ease,
			border-color 0.15s ease;
	}

	.edit-button:hover {
		border-color: var(--app-primary-hover);
		background: var(--app-surface-soft);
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
		.print-hint {
			display: none !important;
		}
	}
</style>
