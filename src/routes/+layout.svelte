<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import favicon from '#lib/assets/favicon.svg';
	import { initTheme } from '../lib/theme';
	import '../app.css';

	let { children }: { children: Snippet } = $props();

	onMount(() => initTheme());
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

{@render children()}
