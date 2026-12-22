<script lang="ts">
	import { flushSync } from 'svelte';
	import {
		INVOICE_LANGUAGES,
		INVOICE_TEMPLATES,
		type InvoiceDocumentData,
		type InvoiceLanguage,
		type InvoiceTemplateId
	} from '../invoices';
	import InvoiceDocument from './InvoiceDocument.svelte';

	const sampleBase: Omit<InvoiceDocumentData, 'template' | 'language'> = {
		number: 'JQ-2026-014',
		statusLabel: 'Deposit · 50%',
		issueDate: '2026-12-09',
		dueDateLabel: 'Due on receipt',
		currency: 'USD',
		taxRateBps: 1150,
		subtotalCents: 475000,
		taxCents: 54625,
		totalCents: 529625,
		balanceLabel: 'Balance on delivery',
		balanceCents: 200000,
		terms: '50% deposit on signing. Work begins once the deposit clears.',
		paymentInstructions: 'ACH or bank transfer. Banking details shared separately.',
		notes: 'Thank you for your business. Looking forward to building something lasting.',
		issuer: {
			name: 'Juaniquillo Studio',
			address: '123 Calle Sol\nSan Juan, PR 00901',
			contact: 'hello@juaniquillo.test · (787) 555-0100',
			taxId: 'EIN / Tax ID: 12-3456789',
			footerName: 'Juaniquillo Studio'
		},
		client: {
			name: 'Northwind Labs',
			company: 'Product design studio',
			address: '45 Harbor Ave\nMayagüez, PR 00680',
			email: 'billing@northwind.test'
		},
		items: [
			{
				title: 'Phase A — Website redesign',
				description: 'Discovery, design system, and responsive front-end build.',
				quantityMilli: 1000,
				unitPriceCents: 400000,
				amountCents: 400000
			},
			{
				title: 'Care plan',
				description: 'Hosting, updates, and support · 3 months',
				quantityMilli: 3000,
				unitPriceCents: 25000,
				amountCents: 75000
			}
		]
	};

	type ScopedTransitionElement = HTMLElement & {
		startViewTransition?: (callback: () => void) => { ready: Promise<void> };
	};

	let template = $state<InvoiceTemplateId>('classic');
	let language = $state<InvoiceLanguage>('en');
	let showcase = $state<HTMLDivElement>();

	const invoice = $derived<InvoiceDocumentData>({
		...sampleBase,
		template,
		language
	});

	function runPreviewTransition(update: () => void) {
		const scope = showcase as ScopedTransitionElement | undefined;
		if (!scope?.startViewTransition) {
			update();
			return;
		}

		const transition = scope.startViewTransition(() => {
			flushSync(update);
		});
		transition.ready.catch(() => {});
	}

	function selectTemplate(next: InvoiceTemplateId) {
		if (next === template) return;
		runPreviewTransition(() => {
			template = next;
		});
	}

	function selectLanguage(next: InvoiceLanguage) {
		if (next === language) return;
		runPreviewTransition(() => {
			language = next;
		});
	}
</script>

<figure class="showcase">
	<div class="showcase-frame" bind:this={showcase}>
		<div class="controls">
			<fieldset class="control-group">
				<legend>Template</legend>
				<div class="chips">
					{#each INVOICE_TEMPLATES as option (option.id)}
						{@const inputId = `showcase-template-${option.id}`}
						<label class="chip" for={inputId}>
							<input
								id={inputId}
								type="radio"
								name="showcase-template"
								value={option.id}
								checked={template === option.id}
								onchange={() => selectTemplate(option.id)}
							/>
							<span class="chip-dot" aria-hidden="true"></span>
							<span>{option.name}</span>
						</label>
					{/each}
				</div>
			</fieldset>

			<fieldset class="control-group language-group">
				<legend>Document language</legend>
				<div class="chips">
					{#each INVOICE_LANGUAGES as option (option.id)}
						{@const inputId = `showcase-language-${option.id}`}
						<label class="chip" for={inputId}>
							<input
								id={inputId}
								type="radio"
								name="showcase-language"
								value={option.id}
								checked={language === option.id}
								onchange={() => selectLanguage(option.id)}
							/>
							<span class="chip-dot" aria-hidden="true"></span>
							<span>{option.name}</span>
						</label>
					{/each}
				</div>
			</fieldset>
		</div>

		<div class="sheet-stage">
			<InvoiceDocument {invoice} />
		</div>
	</div>

	<figcaption>
		<span class="live-dot" aria-hidden="true"></span>
		<strong>Live preview</strong> — the real invoice templates. Labels and dates follow the language;
		whatever you type stays exactly as entered.
	</figcaption>
</figure>

<style>
	.showcase {
		min-inline-size: 0;
		margin: 0;
	}

	.showcase-frame {
		container: showcase / inline-size;
		padding: 14px;
		border: 1px solid var(--app-border);
		border-radius: 28px;
		background: color-mix(in oklab, var(--app-surface) 82%, transparent);
		box-shadow:
			0 32px 74px rgb(20 33 61 / 16%),
			inset 0 1px 0 rgb(255 255 255 / 75%);
		backdrop-filter: blur(18px);
	}

	.controls {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: start;
		gap: 12px 18px;
		padding: 4px 6px 14px;
	}

	.control-group {
		min-inline-size: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}

	.control-group legend {
		margin-block-end: 7px;
		padding: 0;
		color: var(--app-muted);
		font-size: 10px;
		font-weight: 700;
		letter-spacing: 0.14em;
		text-transform: uppercase;
	}

	.chips {
		display: flex;
		flex-wrap: wrap;
		flex-wrap: balance;
		gap: 6px;
	}

	.chip {
		position: relative;
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-block-size: 36px;
		padding: 6px 10px;
		border: 1px solid var(--app-border);
		border-radius: 999px;
		background: var(--app-surface-soft);
		color: var(--app-muted-strong);
		font-size: 12px;
		font-weight: 600;
		line-height: 1;
		white-space: nowrap;
		cursor: pointer;
		user-select: none;
		transition:
			background-color 0.15s ease,
			border-color 0.15s ease,
			color 0.15s ease,
			box-shadow 0.15s ease;
	}

	.chip:hover {
		border-color: var(--app-border-hover);
		color: var(--app-text);
	}

	.chip:has(input:checked) {
		border-color: var(--app-primary);
		background: var(--app-primary);
		box-shadow: var(--app-shadow-sm);
		color: var(--app-primary-text);
	}

	.chip:has(input:focus-visible) {
		outline: 3px solid var(--app-focus);
		outline-offset: 2px;
	}

	.chip input {
		position: absolute;
		inline-size: 1px;
		block-size: 1px;
		margin: -1px;
		padding: 0;
		overflow: hidden;
		clip-path: inset(50%);
		border: 0;
		white-space: nowrap;
	}

	.chip-dot {
		flex: none;
		inline-size: 6px;
		block-size: 6px;
		border-radius: 50%;
		background: currentColor;
		opacity: 0.35;
		transition:
			opacity 0.15s ease,
			background-color 0.15s ease;
	}

	.chip:has(input:checked) .chip-dot {
		background: light-dark(var(--gold), var(--navy));
		box-shadow: 0 0 0 2px rgb(200 162 74 / 25%);
		opacity: 1;
	}

	.sheet-stage {
		view-transition-name: invoice-showcase;
		color-scheme: only light;
		overflow: clip;
		padding: clamp(14px, 2.8cqi, 26px);
		border-radius: 20px;
		background:
			radial-gradient(42rem 24rem at 100% 0%, rgb(200 162 74 / 28%), transparent 60%),
			linear-gradient(145deg, #172747 0%, var(--navy) 58%, #0d172b 100%);
	}

	.sheet-stage :global(.sheet) {
		max-inline-size: 100%;
		box-shadow:
			0 24px 54px rgb(4 10 22 / 32%),
			0 2px 0 rgb(20 33 61 / 6%);
	}

	figcaption {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 4px 7px;
		margin-block-start: 14px;
		padding-inline: 6px;
		color: var(--app-muted-strong);
		font-size: 12px;
		line-height: 1.55;
		text-wrap: pretty;
	}

	figcaption strong {
		color: var(--app-text);
		font-weight: 700;
	}

	.live-dot {
		flex: none;
		inline-size: 7px;
		block-size: 7px;
		margin-block-start: 2px;
		border-radius: 50%;
		background: var(--app-gold);
		box-shadow: 0 0 0 3px rgb(200 162 74 / 22%);
	}

	@container showcase (inline-size < 570px) {
		.controls {
			grid-template-columns: minmax(0, 1fr);
		}
	}

	@media (pointer: coarse) {
		.chip {
			min-block-size: 44px;
			padding-inline: 13px;
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		:global(::view-transition-group(invoice-showcase)) {
			animation-duration: 320ms;
			animation-timing-function: cubic-bezier(0.2, 0.8, 0.2, 1);
		}

		:global(::view-transition-old(invoice-showcase)),
		:global(::view-transition-new(invoice-showcase)) {
			animation-duration: 280ms;
			animation-timing-function: ease-out;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		:global(::view-transition-group(*)),
		:global(::view-transition-old(*)),
		:global(::view-transition-new(*)) {
			animation: none !important;
		}
	}

	@media (forced-colors: active) {
		.chip:has(input:checked) {
			outline: 2px solid Highlight;
			outline-offset: -2px;
		}
	}
</style>
