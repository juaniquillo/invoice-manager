<script lang="ts">
	import ClientForm from '#lib/components/ClientForm.svelte';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	const emptyErrors: Partial<Record<'name' | 'company' | 'address' | 'email', string>> = {};
	const values = $derived(form?.values ?? data.values);
	const errors = $derived(form?.errors ?? emptyErrors);
</script>

<svelte:head>
	<title>New client · Invoice Manager</title>
</svelte:head>

<div class="page">
	<header class="page-head">
		<p class="kicker">Clients</p>
		<h1 id="client-form-title">New client</h1>
		<p class="lede">Add the person or business you invoice. You can change these details later.</p>
	</header>

	<ClientForm {values} {errors} message={form?.message ?? ''} submitLabel="Create client" />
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
</style>
