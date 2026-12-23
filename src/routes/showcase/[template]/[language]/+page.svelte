<script lang="ts">
	import InvoiceDocument from '#lib/components/InvoiceDocument.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<svelte:head>
	<title>Showcase capture</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<main class="capture">
	<div class="capture-sheet">
		<InvoiceDocument invoice={data.invoice} />
	</div>
</main>

<style>
	:global(html),
	:global(body) {
		background: transparent !important;
		color-scheme: only light;
	}

	:global(body) {
		overflow: hidden;
	}

	.capture {
		inline-size: 860px;
		margin: 0;
		padding: 0;
	}

	.capture-sheet {
		inline-size: 860px;
	}

	.capture-sheet :global(.sheet) {
		inline-size: 860px;
		max-inline-size: 860px;
		min-block-size: 1113px;
		margin: 0;
	}
</style>
