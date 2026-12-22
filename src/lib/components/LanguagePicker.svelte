<script lang="ts">
	import { untrack } from 'svelte';
	import { INVOICE_LANGUAGES } from '../invoices';

	let {
		name,
		value,
		labelledby,
		describedby
	}: {
		name: string;
		value: string;
		labelledby: string;
		describedby?: string;
	} = $props();

	let selected = $state(untrack(() => value));
	let lastValue = untrack(() => value);
	$effect(() => {
		if (value !== lastValue) {
			lastValue = value;
			selected = value;
		}
	});
</script>

<div
	class="language-picker"
	role="radiogroup"
	aria-labelledby={labelledby}
	aria-describedby={describedby}
>
	{#each INVOICE_LANGUAGES as option (option.id)}
		{@const inputId = `${name}-${option.id}`}
		<label class="option" class:selected={selected === option.id} for={inputId}>
			<input
				id={inputId}
				type="radio"
				{name}
				value={option.id}
				bind:group={selected}
				aria-describedby={describedby}
			/>
			<span class="card">
				<span class="copy">
					<span class="option-name">{option.name}</span>
					<span class="option-desc">{option.description}</span>
				</span>
				<span class="sample" aria-hidden="true">{option.sample}</span>
				{#if selected === option.id}
					<span class="check" aria-hidden="true">✓</span>
				{/if}
			</span>
		</label>
	{/each}
</div>

<style>
	.language-picker {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 12px;
		max-width: 46rem;
		margin-top: 12px;
	}

	.option {
		position: relative;
		display: block;
		min-width: 0;
		cursor: pointer;
	}

	.option input {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: -1px;
		padding: 0;
		overflow: hidden;
		clip-path: inset(50%);
		border: 0;
		white-space: nowrap;
	}

	.card {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		height: 100%;
		min-height: 76px;
		padding: 12px 14px;
		border: 1.5px solid var(--app-border);
		border-radius: 13px;
		background: var(--app-surface);
		transition:
			border-color 0.15s ease,
			box-shadow 0.15s ease,
			background-color 0.15s ease;
	}

	.option:hover .card {
		border-color: var(--app-border-hover);
		box-shadow: var(--app-shadow-sm);
	}

	.option.selected .card {
		border-color: var(--app-primary);
		background: var(--app-surface-tint);
		box-shadow:
			0 0 0 2px color-mix(in oklab, var(--app-primary) 12%, transparent),
			var(--app-shadow-md);
	}

	.option input:focus-visible + .card {
		outline: 3px solid var(--app-focus);
		outline-offset: 3px;
	}

	.copy {
		display: grid;
		gap: 2px;
		min-width: 0;
	}

	.option-name {
		display: block;
		color: var(--app-text);
		font-size: 13px;
		font-weight: 700;
		line-height: 1.3;
	}

	.option-desc {
		display: block;
		color: var(--app-muted-strong);
		font-size: 11.5px;
		line-height: 1.45;
	}

	.sample {
		flex: none;
		padding: 7px 10px;
		border-radius: 8px;
		background: var(--app-surface-soft);
		color: var(--app-muted-strong);
		font-family: var(--font-serif);
		font-size: 12px;
		font-style: italic;
		line-height: 1.25;
		white-space: nowrap;
	}

	.option.selected .sample {
		background: var(--app-gold-soft);
		color: var(--app-gold-ink);
		font-style: normal;
		font-weight: 600;
	}

	.check {
		position: absolute;
		top: -6px;
		right: -6px;
		display: grid;
		place-items: center;
		width: 22px;
		height: 22px;
		border-radius: 50%;
		background: var(--app-primary);
		box-shadow: 0 0 0 3px var(--app-surface);
		color: var(--app-primary-text);
		font-size: 12px;
		font-weight: 800;
		line-height: 1;
	}

	@media (max-width: 720px) {
		.language-picker {
			grid-template-columns: 1fr;
		}
	}

	@media (forced-colors: active) {
		.option.selected .card {
			outline: 2px solid Highlight;
			outline-offset: -2px;
		}
	}
</style>
