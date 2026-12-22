<script lang="ts">
	import type { InvoiceDocumentData } from '../invoices';
	import InvoiceDocument from './InvoiceDocument.svelte';

	let {
		invoice,
		watermark = null,
		watermarkKind = 'void'
	}: {
		invoice: InvoiceDocumentData;
		watermark?: string | null;
		watermarkKind?: 'void' | 'draft';
	} = $props();
</script>

<div class="document-wrap">
	<InvoiceDocument {invoice} />
	{#if watermark}
		<div class="void-overlay" class:draft={watermarkKind === 'draft'} aria-hidden="true">
			<span>{watermark}</span>
		</div>
	{/if}
</div>

<style>
	.document-wrap {
		position: relative;
		width: 100%;
		color-scheme: only light;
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

	.void-overlay.draft span {
		border-color: rgb(154 107 15 / 45%);
		color: rgb(154 107 15 / 32%);
		font-size: clamp(2.5rem, 12vw, 8rem);
		letter-spacing: 0.1em;
	}
</style>
