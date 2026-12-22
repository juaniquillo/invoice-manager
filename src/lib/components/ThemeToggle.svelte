<script lang="ts">
	import { toggleTheme } from '../theme';
</script>

<button type="button" class="theme-toggle" onclick={toggleTheme} title="Switch color theme">
	<span class="icon icon-sun" aria-hidden="true">
		<svg
			viewBox="0 0 24 24"
			width="15"
			height="15"
			fill="none"
			stroke="currentColor"
			stroke-width="2"
			stroke-linecap="round"
			stroke-linejoin="round"
		>
			<circle cx="12" cy="12" r="4" />
			<path
				d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
			/>
		</svg>
	</span>
	<span class="icon icon-moon" aria-hidden="true">
		<svg
			viewBox="0 0 24 24"
			width="15"
			height="15"
			fill="none"
			stroke="currentColor"
			stroke-width="2"
			stroke-linecap="round"
			stroke-linejoin="round"
		>
			<path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5 8.5 8.5 0 1 0 20.5 14.2Z" />
		</svg>
	</span>
	<span class="action-to-dark">Switch to dark theme</span>
	<span class="action-to-light">Switch to light theme</span>
</button>

<style>
	.theme-toggle {
		position: relative;
		display: grid;
		flex: none;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		place-items: center;
		inline-size: 62px;
		block-size: 34px;
		padding: 0;
		border: 1px solid var(--app-border-strong);
		border-radius: 999px;
		background: var(--app-surface-soft);
		color: var(--app-muted);
		font: inherit;
		cursor: pointer;
		transition:
			border-color 0.15s ease,
			background-color 0.15s ease;
	}

	.theme-toggle:hover {
		border-color: var(--app-border-hover);
		background: var(--app-secondary-hover);
	}

	.theme-toggle:focus-visible {
		outline: 3px solid var(--app-focus);
		outline-offset: 3px;
	}

	.theme-toggle::before {
		content: '';
		position: absolute;
		inset-block-start: 4px;
		inset-inline-start: 4px;
		inline-size: calc(50% - 4px);
		block-size: calc(100% - 8px);
		border-radius: 999px;
		background: var(--app-primary);
		box-shadow: var(--app-shadow-sm);
		translate: 0 0;
		pointer-events: none;
		transition:
			translate 0.18s ease,
			background-color 0.18s ease;
	}

	.icon {
		position: relative;
		z-index: 1;
		display: grid;
		place-items: center;
		line-height: 1;
		pointer-events: none;
	}

	.icon-sun {
		color: light-dark(#ffffff, #98a7be);
	}

	.icon-moon {
		color: light-dark(#667085, #14213d);
	}

	.action-to-dark,
	.action-to-light {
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

	.action-to-light {
		display: none;
	}

	@media (prefers-color-scheme: dark) {
		.theme-toggle::before {
			translate: 100% 0;
		}

		.action-to-dark {
			display: none;
		}

		.action-to-light {
			display: block;
		}
	}

	:global(:root:has(> head > meta[name='color-scheme'][content='dark'])) .theme-toggle::before {
		translate: 100% 0;
	}

	:global(:root:has(> head > meta[name='color-scheme'][content='dark'])) .action-to-dark {
		display: none;
	}

	:global(:root:has(> head > meta[name='color-scheme'][content='dark'])) .action-to-light {
		display: block;
	}

	:global(:root:has(> head > meta[name='color-scheme'][content='light'])) .theme-toggle::before {
		translate: 0 0;
	}

	:global(:root:has(> head > meta[name='color-scheme'][content='light'])) .action-to-dark {
		display: block;
	}

	:global(:root:has(> head > meta[name='color-scheme'][content='light'])) .action-to-light {
		display: none;
	}

	@media (pointer: coarse) {
		.theme-toggle {
			inline-size: 68px;
			block-size: 44px;
		}
	}

	@media (forced-colors: active) {
		.theme-toggle::before {
			border: 1px solid Highlight;
			background: Highlight;
		}

		.icon {
			color: ButtonText;
		}
	}
</style>
