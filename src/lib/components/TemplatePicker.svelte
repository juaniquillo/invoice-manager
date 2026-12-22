<script lang="ts">
	import { untrack } from 'svelte';
	import { INVOICE_TEMPLATES } from '../invoices';
	import TemplatePreview from './TemplatePreview.svelte';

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
	class="template-picker"
	role="radiogroup"
	aria-labelledby={labelledby}
	aria-describedby={describedby}
>
	{#each INVOICE_TEMPLATES as option (option.id)}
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
				<span class="preview-wrap">
					<TemplatePreview template={option.id} />
					{#if selected === option.id}
						<span class="check" aria-hidden="true">✓</span>
					{/if}
				</span>
				<span class="copy">
					<span class="option-name">{option.name}</span>
					<span class="option-desc">{option.description}</span>
				</span>
			</span>
		</label>
	{/each}
</div>

<style>
	.template-picker {
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		gap: 12px;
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
		display: flex;
		flex-direction: column;
		gap: 10px;
		height: 100%;
		padding: 8px;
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

	.preview-wrap {
		position: relative;
		display: block;
		color-scheme: only light;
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

	.copy {
		display: block;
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
		margin-top: 3px;
		color: var(--app-muted-strong);
		font-size: 11px;
		line-height: 1.45;
	}

	@media (max-width: 1050px) {
		.template-picker {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}

	@media (max-width: 640px) {
		.template-picker {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 10px;
		}
	}

	@media (max-width: 350px) {
		.template-picker {
			grid-template-columns: 1fr;
		}

		.card {
			flex-direction: row;
			align-items: center;
		}

		.preview-wrap {
			flex: 0 0 110px;
		}

		.copy {
			flex: 1;
		}
	}

	@media (forced-colors: active) {
		.option.selected .card {
			outline: 2px solid Highlight;
			outline-offset: -2px;
		}
	}
</style>
