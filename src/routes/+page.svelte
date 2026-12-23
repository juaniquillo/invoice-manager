<script lang="ts">
	import { resolve } from '$app/paths';
	import ShowcaseInvoice from '#lib/components/ShowcaseInvoice.svelte';
	import ThemeToggle from '#lib/components/ThemeToggle.svelte';

	const year = new Date().getFullYear();
	const workspaceHref = resolve('/admin');
	const sourceUrl = 'https://github.com/juaniquillo/invoice-manager';

	const highlights = [
		'Local SQLite file',
		'Five invoice templates',
		'English & Spanish documents',
		'Browser print-to-PDF'
	];

	const features = [
		{
			icon: 'clients',
			tone: 'gold',
			title: 'Clients in one tidy place',
			description:
				'Keep active clients close, archive past ones, and preserve every invoice record without breaking history.'
		},
		{
			icon: 'calculator',
			tone: 'navy',
			title: 'Draft math, handled',
			description:
				'Line items, decimal quantities, Puerto Rico IVU, and an optional balance reminder are calculated and stored on the server in integer cents.'
		},
		{
			icon: 'layout',
			tone: 'rust',
			title: 'Five finished templates',
			description:
				'Classic, Minimal, Editorial, Studio, and Ledger. Switch templates any time before issuing; the choice locks with the invoice.'
		},
		{
			icon: 'language',
			tone: 'teal',
			title: 'English or Spanish documents',
			description:
				'Translate invoice labels and dates, plus DRAFT and VOID watermarks. Everything you type stays exactly as entered.'
		},
		{
			icon: 'eye',
			tone: 'gold',
			title: 'Preview before you commit',
			description:
				'Save & preview opens the real document with a clear DRAFT watermark, ready to review or print as a marked draft PDF.'
		},
		{
			icon: 'shield',
			tone: 'navy',
			title: 'Clean corrections',
			description:
				'Issued invoices keep a permanent number. Void one without deleting history, then issue a replacement draft under a new number.'
		}
	] as const;

	const steps = [
		{
			title: 'Add clients',
			description: 'Keep active work close and archive past clients without losing invoice history.'
		},
		{
			title: 'Build the draft',
			description:
				'Add line items, tax, terms, and notes. Totals update live and are recalculated on the server.'
		},
		{
			title: 'Save & preview',
			description:
				'Check the saved document with a DRAFT or BORRADOR watermark before anything is numbered.'
		},
		{
			title: 'Issue & export',
			description:
				'Lock the invoice, print to PDF from your browser, and keep a clear record if a correction is ever needed.'
		}
	] as const;
</script>

<svelte:head>
	<title>Invoice Manager · Private, local-first invoicing</title>
	<meta
		name="description"
		content="A private workspace for clients, drafts, and print-ready invoices. Local SQLite, five templates, English or Spanish documents, and browser print-to-PDF."
	/>
</svelte:head>

<a class="skip-link" href="#hero-title">Skip to main content</a>
<div class="scroll-progress" aria-hidden="true"></div>

<div class="landing">
	<header class="site-header">
		<div class="shell header-inner">
			<a class="brand" href={resolve('/')} aria-label="Invoice Manager home">
				<span class="brand-mark" aria-hidden="true">F</span>
				<span class="brand-copy">
					<span class="brand-name">Invoice Manager</span>
					<span class="brand-tagline">Independent invoicing</span>
				</span>
			</a>

			<nav class="primary-nav" aria-label="On this page">
				<a href="#features">Features</a>
				<a href="#workflow">Workflow</a>
				<a href="#local-first">Local-first</a>
			</nav>

			<div class="header-actions">
				<ThemeToggle />
				<a
					class="source-link"
					href={sourceUrl}
					target="_blank"
					rel="noopener noreferrer"
					aria-label="View Invoice Manager source on GitHub (opens in a new tab)"
					title="View source on GitHub"
				>
					<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
						<path
							d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.02 1.75 2.68 1.25 3.33.95.1-.74.4-1.25.72-1.54-2.55-.29-5.23-1.28-5.23-5.68 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .96-.31 3.14 1.18a10.9 10.9 0 0 1 2.86-.39c.97 0 1.95.13 2.86.39 2.18-1.49 3.14-1.18 3.14-1.18.62 1.59.23 2.76.11 3.05.73.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.38-5.25 5.67.41.35.78 1.05.78 2.12 0 1.53-.01 2.76-.01 3.14 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"
						/>
					</svg>
				</a>
				<a class="header-cta" href={workspaceHref}>
					Open workspace
					<svg
						aria-hidden="true"
						viewBox="0 0 24 24"
						width="15"
						height="15"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
						stroke-linejoin="round"
					>
						<path d="M5 12h14" />
						<path d="m13 6 6 6-6 6" />
					</svg>
				</a>
			</div>
		</div>
	</header>

	<main>
		<section class="hero shell" aria-labelledby="hero-title">
			<div class="hero-copy">
				<p class="eyebrow">Private, local-first invoicing</p>
				<h1 id="hero-title" tabindex="-1">
					Invoices,
					<span class="title-accent">without the back office.</span>
				</h1>
				<p class="lede">
					A private workspace for clients, drafts, and print-ready invoices. Five thoughtful
					templates, English or Spanish documents, and every number kept on your own machine.
				</p>

				<div class="hero-actions">
					<a class="primary-cta" href={workspaceHref}>
						Open workspace
						<svg
							aria-hidden="true"
							viewBox="0 0 24 24"
							width="17"
							height="17"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
							stroke-linecap="round"
							stroke-linejoin="round"
						>
							<path d="M5 12h14" />
							<path d="m13 6 6 6-6 6" />
						</svg>
					</a>
					<a class="text-link" href="#features">See what’s inside</a>
				</div>

				<ul class="hero-points" role="list">
					{#each highlights as item (item)}
						<li>
							<svg
								aria-hidden="true"
								viewBox="0 0 24 24"
								width="15"
								height="15"
								fill="none"
								stroke="currentColor"
								stroke-width="2.4"
								stroke-linecap="round"
								stroke-linejoin="round"
							>
								<path d="m5 12.5 4.2 4.2L19 7" />
							</svg>
							<span>{item}</span>
						</li>
					{/each}
				</ul>
			</div>

			<div class="hero-showcase">
				<ShowcaseInvoice />
			</div>
		</section>

		<section id="features" class="section shell" aria-labelledby="features-title">
			<header class="section-head reveal">
				<p class="section-kicker">Inside the workspace</p>
				<h2 id="features-title">Everything from first draft to final record.</h2>
				<p class="section-lede">
					Built around the way a small studio actually invoices: prepare carefully, preview the
					document, then keep a clean paper trail.
				</p>
			</header>

			<div class="feature-grid">
				{#each features as feature (feature.title)}
					<article class="feature-card reveal">
						<span class="feature-icon" data-tone={feature.tone} aria-hidden="true">
							<svg
								viewBox="0 0 24 24"
								width="20"
								height="20"
								fill="none"
								stroke="currentColor"
								stroke-width="1.8"
								stroke-linecap="round"
								stroke-linejoin="round"
							>
								{#if feature.icon === 'clients'}
									<path d="M16 19v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 17.5V19" />
									<circle cx="10" cy="8" r="3.2" />
									<path d="M20 19v-1.2a3 3 0 0 0-2.2-2.9" />
									<path d="M15.5 5.3a3.2 3.2 0 0 1 0 6.2" />
								{:else if feature.icon === 'calculator'}
									<rect x="5" y="3" width="14" height="18" rx="2" />
									<path d="M8.5 7h7" />
									<path d="M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01" />
									<path d="M8.5 15h.01M12 15h.01M15.5 15h.01" />
									<path d="M8.5 18.5h7" />
								{:else if feature.icon === 'layout'}
									<rect x="3" y="4" width="18" height="16" rx="2.5" />
									<path d="M3 9h18M9 9v11" />
								{:else if feature.icon === 'language'}
									<circle cx="12" cy="12" r="9" />
									<path d="M3.5 12h17" />
									<path d="M12 3a14 14 0 0 1 0 18a14 14 0 0 1 0-18Z" />
								{:else if feature.icon === 'eye'}
									<path
										d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z"
									/>
									<circle cx="12" cy="12" r="2.8" />
								{:else}
									<path d="M12 3 4.5 6v5.5c0 4.6 3 7.8 7.5 9.5 4.5-1.7 7.5-4.9 7.5-9.5V6L12 3Z" />
									<path d="m8.8 12.2 2.2 2.2 4.3-4.4" />
								{/if}
							</svg>
						</span>
						<h3>{feature.title}</h3>
						<p>{feature.description}</p>
					</article>
				{/each}
			</div>
		</section>

		<section id="workflow" class="section shell" aria-labelledby="workflow-title">
			<header class="section-head reveal">
				<p class="section-kicker">A calmer workflow</p>
				<h2 id="workflow-title">Draft, check, issue. Nothing slips through.</h2>
				<p class="section-lede">
					Every step keeps you in control of what gets printed—and leaves a clear trail when
					something needs correcting.
				</p>
			</header>

			<div class="workflow-panel reveal">
				<ol class="workflow" role="list">
					{#each steps as step, index (step.title)}
						<li>
							<span class="step-number" aria-hidden="true">
								{String(index + 1).padStart(2, '0')}
							</span>
							<h3>{step.title}</h3>
							<p>{step.description}</p>
						</li>
					{/each}
				</ol>
			</div>
		</section>

		<section id="local-first" class="section shell" aria-labelledby="local-title">
			<div class="local-panel reveal">
				<div class="local-copy">
					<p class="local-kicker">Local-first by design</p>
					<h2 id="local-title">Your invoices belong on your machine.</h2>
					<p>
						No cloud account, no sync queue, no external services. Invoice Manager keeps everything
						in a local SQLite database and prints clean PDFs straight from your browser.
					</p>
					<p class="local-note">
						Perfect for a one-person studio on a trusted laptop or private home network.
					</p>
				</div>

				<ul class="local-list" role="list">
					<li>
						<svg
							aria-hidden="true"
							viewBox="0 0 24 24"
							width="16"
							height="16"
							fill="none"
							stroke="currentColor"
							stroke-width="2.2"
							stroke-linecap="round"
							stroke-linejoin="round"
						>
							<path d="m5 12.5 4.2 4.2L19 7" />
						</svg>
						<span>One SQLite file: <code>data/invoices.sqlite</code></span>
					</li>
					<li>
						<svg
							aria-hidden="true"
							viewBox="0 0 24 24"
							width="16"
							height="16"
							fill="none"
							stroke="currentColor"
							stroke-width="2.2"
							stroke-linecap="round"
							stroke-linejoin="round"
						>
							<path d="m5 12.5 4.2 4.2L19 7" />
						</svg>
						<span>One administrator account with Argon2id password hashing</span>
					</li>
					<li>
						<svg
							aria-hidden="true"
							viewBox="0 0 24 24"
							width="16"
							height="16"
							fill="none"
							stroke="currentColor"
							stroke-width="2.2"
							stroke-linecap="round"
							stroke-linejoin="round"
						>
							<path d="m5 12.5 4.2 4.2L19 7" />
						</svg>
						<span>Browser print-to-PDF with no extra PDF library or service</span>
					</li>
					<li>
						<svg
							aria-hidden="true"
							viewBox="0 0 24 24"
							width="16"
							height="16"
							fill="none"
							stroke="currentColor"
							stroke-width="2.2"
							stroke-linecap="round"
							stroke-linejoin="round"
						>
							<path d="m5 12.5 4.2 4.2L19 7" />
						</svg>
						<span>Verified backup and restore scripts included in the project</span>
					</li>
				</ul>
			</div>
		</section>

		<section class="closing shell" aria-labelledby="closing-title">
			<p class="section-kicker">Ready when you are</p>
			<h2 id="closing-title">A quieter way to send the invoice.</h2>
			<p class="closing-text">
				Open the workspace, add a client, and turn your next project into a polished draft in a few
				minutes.
			</p>
			<a class="primary-cta" href={workspaceHref}>
				Open workspace
				<svg
					aria-hidden="true"
					viewBox="0 0 24 24"
					width="17"
					height="17"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					stroke-linecap="round"
					stroke-linejoin="round"
				>
					<path d="M5 12h14" />
					<path d="m13 6 6 6-6 6" />
				</svg>
			</a>
		</section>
	</main>

	<footer class="site-footer">
		<div class="shell footer-inner">
			<div class="footer-brand">
				<span class="brand-mark small" aria-hidden="true">F</span>
				<span>Invoice Manager · {year}</span>
			</div>
			<div class="footer-meta">
				<p>SvelteKit · SQLite · Private by default</p>
				<a class="footer-link" href={sourceUrl} target="_blank" rel="noopener noreferrer">
					<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true">
						<path
							d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.02 1.75 2.68 1.25 3.33.95.1-.74.4-1.25.72-1.54-2.55-.29-5.23-1.28-5.23-5.68 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .96-.31 3.14 1.18a10.9 10.9 0 0 1 2.86-.39c.97 0 1.95.13 2.86.39 2.18-1.49 3.14-1.18 3.14-1.18.62 1.59.23 2.76.11 3.05.73.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.38-5.25 5.67.41.35.78 1.05.78 2.12 0 1.53-.01 2.76-.01 3.14 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"
						/>
					</svg>
					<span>View source on GitHub</span>
					<span class="visually-hidden"> (opens in a new tab)</span>
				</a>
			</div>
		</div>
	</footer>
</div>

<style>
	:global(html) {
		scroll-padding-block-start: 5.5rem;
	}

	@media (prefers-reduced-motion: no-preference) {
		:global(html) {
			scroll-behavior: smooth;
		}
	}

	.landing {
		min-block-size: 100dvb;
	}

	.shell {
		width: min(100% - clamp(32px, 5vw, 56px), 1240px);
		margin-inline: auto;
	}

	.skip-link {
		position: fixed;
		z-index: 200;
		inset-block-start: 12px;
		inset-inline-start: 12px;
		padding: 10px 14px;
		border-radius: 10px;
		background: var(--app-primary);
		box-shadow: var(--app-shadow-lg);
		color: var(--app-primary-text);
		font-size: 13px;
		font-weight: 700;
		text-decoration: none;
		transform: translateY(-160%);
		transition: transform 0.15s ease;
	}

	.skip-link:focus-visible {
		transform: translateY(0);
	}

	.scroll-progress {
		position: fixed;
		z-index: 150;
		inset: 0 0 auto;
		block-size: 3px;
		background: linear-gradient(90deg, var(--app-gold), light-dark(#ecd18c, #f7e3b0));
		pointer-events: none;
		display: none;
		transform-origin: 0 50%;
	}

	@keyframes scroll-progress-grow {
		from {
			transform: scaleX(0);
		}

		to {
			transform: scaleX(1);
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		@supports (animation-timeline: scroll()) {
			.scroll-progress {
				display: block;
				animation: scroll-progress-grow linear both;
				animation-timeline: scroll(root block);
			}
		}
	}

	.site-header {
		position: sticky;
		z-index: 100;
		inset-block-start: 0;
		border-block-end: 1px solid var(--app-border);
		background: var(--app-header-bg);
		backdrop-filter: blur(18px) saturate(1.2);
	}

	.header-inner {
		display: grid;
		grid-template-columns: auto 1fr auto;
		align-items: center;
		gap: 14px 24px;
		min-block-size: 72px;
	}

	.brand {
		display: inline-flex;
		align-items: center;
		gap: 11px;
		min-block-size: 44px;
		color: inherit;
		text-decoration: none;
	}

	.brand-mark {
		display: grid;
		flex: none;
		place-items: center;
		inline-size: 40px;
		block-size: 40px;
		border-radius: 11px;
		background: var(--app-primary);
		box-shadow: inset 0 -3px 0 var(--app-gold);
		color: var(--app-primary-text);
		font-family: var(--font-serif);
		font-size: 19px;
		font-weight: 700;
	}

	.brand-mark.small {
		inline-size: 28px;
		block-size: 28px;
		border-radius: 8px;
		font-size: 14px;
	}

	.brand-copy {
		display: grid;
		gap: 1px;
	}

	.brand-name {
		color: var(--app-text);
		font-size: 14.5px;
		font-weight: 700;
		letter-spacing: -0.01em;
		line-height: 1.25;
		white-space: nowrap;
	}

	.brand-tagline {
		color: var(--app-muted-strong);
		font-size: 11.5px;
		line-height: 1.3;
	}

	.primary-nav {
		display: flex;
		flex-wrap: wrap;
		flex-wrap: balance;
		align-items: center;
		justify-content: center;
		gap: 4px clamp(14px, 2.4vw, 28px);
	}

	.primary-nav a {
		display: inline-flex;
		align-items: center;
		min-block-size: 44px;
		padding-inline: 2px;
		color: var(--app-muted-strong);
		font-size: 13px;
		font-weight: 600;
		text-decoration: none;
		text-underline-offset: 4px;
		transition: color 0.15s ease;
	}

	.primary-nav a:hover {
		color: var(--app-text);
		text-decoration: underline;
	}

	.header-actions {
		display: flex;
		align-items: center;
		gap: 10px;
	}

	.source-link {
		display: grid;
		flex: none;
		place-items: center;
		inline-size: 42px;
		block-size: 42px;
		border: 1px solid var(--app-border-strong);
		border-radius: 10px;
		background: var(--app-surface);
		color: var(--app-muted-strong);
		text-decoration: none;
		transition:
			background-color 0.15s ease,
			border-color 0.15s ease,
			color 0.15s ease;
	}

	.source-link:hover {
		border-color: var(--app-border-hover);
		background: var(--app-secondary-hover);
		color: var(--app-text);
	}

	.source-link:focus-visible {
		outline: 3px solid var(--app-focus);
		outline-offset: 2px;
	}

	.source-link svg {
		display: block;
	}

	.header-cta {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 7px;
		min-block-size: 42px;
		padding: 9px 14px;
		border: 1px solid var(--app-primary-border);
		border-radius: 10px;
		background: var(--app-primary);
		box-shadow: var(--app-shadow-sm);
		color: var(--app-primary-text);
		font-size: 12.5px;
		font-weight: 700;
		text-decoration: none;
		white-space: nowrap;
		transition:
			background-color 0.15s ease,
			border-color 0.15s ease,
			translate 0.15s ease;
	}

	.header-cta:hover {
		border-color: var(--app-primary-hover);
		background: var(--app-primary-hover);
	}

	.hero {
		position: relative;
		display: grid;
		grid-template-columns: minmax(0, 0.84fr) minmax(0, 1.16fr);
		align-items: start;
		gap: clamp(32px, 5vw, 68px);
		padding-block: clamp(48px, 6vw, 86px) clamp(64px, 8vw, 108px);
	}

	.hero::before {
		content: '';
		position: absolute;
		z-index: 0;
		inset: -36px 0 auto;
		block-size: 670px;
		background-image:
			linear-gradient(light-dark(rgb(20 33 61 / 5%), rgb(255 255 255 / 4%)) 1px, transparent 1px),
			linear-gradient(
				90deg,
				light-dark(rgb(20 33 61 / 5%), rgb(255 255 255 / 4%)) 1px,
				transparent 1px
			);
		background-size: 44px 44px;
		mask-image: radial-gradient(60% 55% at 55% 35%, black, transparent 78%);
		pointer-events: none;
	}

	.hero > * {
		position: relative;
		z-index: 1;
	}

	.hero-copy {
		min-inline-size: 0;
		padding-block-start: clamp(4px, 1.2vw, 18px);
	}

	.eyebrow,
	.section-kicker,
	.local-kicker {
		display: flex;
		align-items: center;
		gap: 10px;
		margin: 0 0 18px;
		color: var(--app-gold-ink);
		font-size: 11px;
		font-weight: 700;
		letter-spacing: 0.15em;
		text-transform: uppercase;
	}

	.eyebrow::before,
	.section-kicker::before {
		content: '';
		flex: none;
		inline-size: 28px;
		block-size: 2px;
		border-radius: 999px;
		background: var(--app-gold);
	}

	h1 {
		margin: 0;
		color: var(--app-text);
		font-family: var(--font-serif);
		font-size: clamp(2.8rem, 1.25rem + 4.8vw, 5.4rem);
		font-weight: 700;
		letter-spacing: -0.045em;
		line-height: 0.95;
		text-wrap: balance;
	}

	h1:focus-visible {
		outline: 3px solid var(--app-focus);
		outline-offset: 6px;
		border-radius: 4px;
	}

	.title-accent {
		display: block;
		color: var(--app-gold-ink);
		font-style: italic;
		font-weight: 500;
		letter-spacing: -0.04em;
		text-wrap: balance;
	}

	.lede {
		max-inline-size: 34rem;
		margin: 24px 0 0;
		color: var(--app-muted-strong);
		font-size: clamp(1rem, 0.95rem + 0.25vw, 1.14rem);
		line-height: 1.65;
		text-wrap: pretty;
	}

	.hero-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px 22px;
		margin-block-start: 30px;
	}

	.primary-cta {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 9px;
		min-block-size: 50px;
		padding: 13px 20px;
		border: 1px solid var(--app-primary-border);
		border-radius: 12px;
		background: var(--app-primary);
		box-shadow: var(--app-shadow-md);
		color: var(--app-primary-text);
		font-size: 14px;
		font-weight: 700;
		text-decoration: none;
		white-space: nowrap;
		transition:
			background-color 0.15s ease,
			border-color 0.15s ease,
			translate 0.15s ease;
	}

	.primary-cta:hover {
		border-color: var(--app-primary-hover);
		background: var(--app-primary-hover);
		translate: 0 -1px;
	}

	.text-link {
		display: inline-flex;
		align-items: center;
		min-block-size: 44px;
		padding-inline: 2px;
		color: var(--app-link);
		font-size: 13.5px;
		font-weight: 600;
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 4px;
	}

	.text-link:hover {
		color: var(--app-text);
		text-decoration-thickness: 2px;
	}

	.hero-points {
		display: flex;
		flex-wrap: wrap;
		flex-wrap: balance;
		gap: 8px 18px;
		margin: 28px 0 0;
		padding: 0;
		list-style: none;
	}

	.hero-points li {
		display: inline-flex;
		align-items: center;
		gap: 7px;
		color: var(--app-muted-strong);
		font-size: 12.5px;
		line-height: 1.4;
	}

	.hero-points svg {
		flex: none;
		color: var(--app-gold-ink);
	}

	.hero-showcase {
		min-inline-size: 0;
	}

	.section {
		padding-block-start: clamp(68px, 8vw, 112px);
	}

	.reveal {
		min-inline-size: 0;
	}

	@keyframes reveal-up {
		from {
			opacity: 0;
			translate: 0 1.25rem;
		}

		to {
			opacity: 1;
			translate: 0 0;
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		@supports ((animation-timeline: view()) and (animation-range: entry)) {
			.reveal {
				animation: reveal-up linear both;
				animation-timeline: view();
				animation-range: entry 0% entry 55%;
			}
		}
	}

	.section-head {
		max-inline-size: 46rem;
	}

	h2 {
		margin: 0;
		color: var(--app-text);
		font-family: var(--font-serif);
		font-size: clamp(2rem, 1.25rem + 2.6vw, 3.15rem);
		font-weight: 700;
		letter-spacing: -0.035em;
		line-height: 1.06;
		text-wrap: balance;
	}

	.section-lede {
		margin: 16px 0 0;
		color: var(--app-muted-strong);
		font-size: clamp(0.98rem, 0.94rem + 0.2vw, 1.08rem);
		line-height: 1.65;
		text-wrap: pretty;
	}

	.feature-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 19rem), 1fr));
		gap: 16px;
		margin-block-start: 36px;
	}

	.feature-card {
		container-type: inline-size;
		display: grid;
		grid-template-rows: auto auto 1fr;
		align-content: start;
		gap: 12px;
		min-inline-size: 0;
		padding: 22px;
		border: 1px solid var(--app-border);
		border-radius: 18px;
		background: var(--app-surface-glass);
		box-shadow: var(--app-shadow-sm);
		backdrop-filter: blur(10px);
	}

	.feature-icon {
		display: grid;
		place-items: center;
		inline-size: 40px;
		block-size: 40px;
		border-radius: 12px;
		background: var(--app-gold-soft);
		color: var(--app-gold-ink);
	}

	.feature-icon[data-tone='navy'] {
		background: light-dark(#e8eef9, #172a4d);
		color: var(--app-link);
	}

	.feature-icon[data-tone='rust'] {
		background: light-dark(#fdf0e5, #3a2117);
		color: light-dark(#9a3412, #f5b382);
	}

	.feature-icon[data-tone='teal'] {
		background: light-dark(#e3f7f3, #12312e);
		color: light-dark(#0f5f58, #8be3d8);
	}

	.feature-card h3 {
		margin: 0;
		color: var(--app-text);
		font-size: 15px;
		font-weight: 700;
		letter-spacing: -0.015em;
		line-height: 1.3;
	}

	.feature-card p {
		margin: 0;
		color: var(--app-muted-strong);
		font-size: 13px;
		line-height: 1.62;
		text-wrap: pretty;
	}

	@container (inline-size > 22rem) {
		.feature-icon {
			inline-size: 44px;
			block-size: 44px;
		}

		.feature-card h3 {
			font-size: 15.5px;
		}

		.feature-card p {
			font-size: 13.5px;
		}
	}

	.workflow-panel {
		margin-block-start: 36px;
		padding: clamp(22px, 4vw, 40px);
		border: 1px solid var(--app-border);
		border-radius: 26px;
		background: var(--app-surface-glass);
		box-shadow: var(--app-shadow-md);
		backdrop-filter: blur(12px);
	}

	.workflow {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 13.5rem), 1fr));
		gap: clamp(20px, 3vw, 34px);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.workflow li {
		position: relative;
		min-inline-size: 0;
		padding-block-start: 16px;
		border-block-start: 2px solid var(--app-border);
	}

	.workflow li::before {
		content: '';
		position: absolute;
		inset-block-start: -2px;
		inset-inline-start: 0;
		inline-size: 42px;
		block-size: 2px;
		background: var(--app-gold);
	}

	.step-number {
		display: inline-block;
		margin-block-end: 10px;
		color: var(--app-gold-ink);
		font-family: var(--font-serif);
		font-size: 13px;
		font-weight: 700;
		letter-spacing: 0.08em;
	}

	.workflow h3 {
		margin: 0 0 8px;
		color: var(--app-text);
		font-family: var(--font-serif);
		font-size: 1.3rem;
		font-weight: 700;
		letter-spacing: -0.02em;
		line-height: 1.2;
	}

	.workflow p {
		margin: 0;
		color: var(--app-muted-strong);
		font-size: 13px;
		line-height: 1.62;
		text-wrap: pretty;
	}

	.local-panel {
		position: relative;
		isolation: isolate;
		display: grid;
		grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
		align-items: center;
		gap: clamp(28px, 4vw, 56px);
		overflow: clip;
		padding: clamp(28px, 4.5vw, 54px);
		border-radius: 28px;
		background:
			radial-gradient(34rem 24rem at 108% 112%, rgb(200 162 74 / 34%), transparent 60%),
			linear-gradient(145deg, #172747 0%, var(--navy) 56%, #0d172b 100%);
		box-shadow: 0 28px 60px rgb(20 33 61 / 24%);
		color: var(--white);
	}

	.local-panel::before,
	.local-panel::after {
		content: '';
		position: absolute;
		z-index: -1;
		border-radius: 50%;
		pointer-events: none;
	}

	.local-panel::before {
		inset-block-start: -130px;
		inset-inline-end: -115px;
		inline-size: 330px;
		block-size: 330px;
		border: 1px solid rgb(255 255 255 / 10%);
	}

	.local-panel::after {
		inset-block-start: -44px;
		inset-inline-end: -36px;
		inline-size: 150px;
		block-size: 150px;
		border: 1px solid rgb(200 162 74 / 30%);
	}

	.local-kicker {
		color: #e5c579;
	}

	.local-panel h2 {
		color: var(--white);
	}

	.local-copy p {
		max-inline-size: 34rem;
		margin: 18px 0 0;
		color: #d7dfef;
		font-size: 15px;
		line-height: 1.68;
		text-wrap: pretty;
	}

	.local-copy .local-note {
		margin-block-start: 12px;
		color: #b9c7e0;
		font-size: 12.5px;
	}

	.local-list {
		display: grid;
		gap: 12px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.local-list li {
		display: flex;
		align-items: flex-start;
		gap: 10px;
		padding: 13px 15px;
		border: 1px solid rgb(255 255 255 / 12%);
		border-radius: 13px;
		background: rgb(255 255 255 / 6%);
		color: #e4ebf8;
		font-size: 13px;
		line-height: 1.5;
	}

	.local-list svg {
		flex: none;
		margin-block-start: 2px;
		color: #e5c579;
	}

	.local-list code {
		padding: 2px 5px;
		border-radius: 5px;
		background: rgb(255 255 255 / 11%);
		color: #fff6dc;
		font-family: ui-monospace, 'SFMono-Regular', Consolas, 'Liberation Mono', monospace;
		font-size: 0.9em;
	}

	.closing {
		padding-block: clamp(78px, 9vw, 126px);
		text-align: center;
	}

	.closing .section-kicker {
		justify-content: center;
	}

	.closing h2 {
		max-inline-size: 44rem;
		margin-inline: auto;
	}

	.closing-text {
		max-inline-size: 36rem;
		margin: 16px auto 0;
		color: var(--app-muted-strong);
		font-size: 15px;
		line-height: 1.65;
		text-wrap: pretty;
	}

	.closing .primary-cta {
		margin-block-start: 28px;
	}

	.site-footer {
		border-block-start: 1px solid var(--app-border);
		color: var(--app-muted-strong);
		font-size: 12px;
	}

	.footer-inner {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 10px 24px;
		padding-block: 22px 28px;
	}

	.footer-brand {
		display: inline-flex;
		align-items: center;
		gap: 10px;
		color: var(--app-text);
		font-weight: 600;
	}

	.footer-inner p {
		margin: 0;
	}

	.footer-meta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px 18px;
	}

	.footer-link {
		display: inline-flex;
		align-items: center;
		gap: 7px;
		min-block-size: 32px;
		color: var(--app-muted-strong);
		font-size: 12px;
		font-weight: 600;
		text-decoration: none;
		text-underline-offset: 4px;
		transition: color 0.15s ease;
	}

	.footer-link:hover {
		color: var(--app-text);
		text-decoration: underline;
	}

	.footer-link:focus-visible {
		border-radius: 4px;
		outline: 3px solid var(--app-focus);
		outline-offset: 3px;
	}

	.footer-link svg {
		flex: none;
	}

	.visually-hidden {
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

	@media (pointer: coarse) {
		.source-link {
			inline-size: 44px;
			block-size: 44px;
		}
	}

	@media (width < 980px) {
		.hero {
			grid-template-columns: minmax(0, 1fr);
			gap: 44px;
		}

		.hero-copy {
			max-inline-size: 42rem;
			padding-block-start: 0;
		}

		.hero-showcase {
			inline-size: 100%;
			max-inline-size: 46rem;
			justify-self: center;
		}

		.local-panel {
			grid-template-columns: minmax(0, 1fr);
		}
	}

	@media (width < 760px) {
		.header-inner {
			grid-template-columns: auto auto;
			justify-content: space-between;
			min-block-size: 64px;
		}

		.primary-nav {
			display: none;
		}

		.hero {
			padding-block-start: 34px;
		}

		.hero::before {
			inset-inline: 0;
			block-size: 480px;
			background-size: 36px 36px;
		}

		.hero-points {
			gap: 8px 14px;
		}
	}

	@media (width < 520px) {
		.shell {
			width: min(100% - 28px, 1240px);
		}

		.header-inner {
			gap: 8px;
		}

		.brand {
			gap: 8px;
		}

		.brand-tagline {
			display: none;
		}

		.brand-mark {
			inline-size: 32px;
			block-size: 32px;
			border-radius: 9px;
			font-size: 15px;
		}

		.brand-name {
			font-size: 13px;
		}

		.header-actions {
			gap: 6px;
		}

		.source-link {
			display: none;
		}

		.header-cta {
			gap: 0;
			min-block-size: 40px;
			padding-inline: 8px;
			font-size: 11.5px;
		}

		.header-cta svg {
			display: none;
		}

		h1 {
			font-size: clamp(2.45rem, 1.2rem + 10vw, 3.5rem);
		}

		.hero-actions {
			align-items: stretch;
			flex-direction: column;
		}

		.primary-cta {
			inline-size: 100%;
		}

		.text-link {
			justify-content: center;
		}

		.workflow-panel {
			padding: 20px;
		}
	}

	@media (width < 350px) {
		.brand-copy {
			display: none;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.skip-link,
		.primary-cta,
		.header-cta {
			transition: none;
		}

		.primary-cta:hover {
			translate: none;
		}
	}
</style>
