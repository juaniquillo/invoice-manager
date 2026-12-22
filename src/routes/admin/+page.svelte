<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const invoicesHref = resolve('/admin/invoices');
	const clientsHref = resolve('/admin/clients');
	const settingsHref = resolve('/admin/settings');
</script>

<svelte:head>
	<title>Overview · Invoice Manager</title>
</svelte:head>

<div class="page">
	<header class="page-head">
		<p class="kicker">Overview</p>
		<h1>Your workspace</h1>
		<p class="lede">
			Signed in as <strong>{data.adminEmail}</strong>. Here is the current state of your invoicing
			workspace.
		</p>
	</header>

	<section class="section" aria-labelledby="at-a-glance-title">
		<div class="section-head">
			<h2 id="at-a-glance-title">At a glance</h2>
			<div class="section-links">
				<a class="section-link" href={invoicesHref}>View all invoices</a>
				<a class="section-link" href={clientsHref}>View all clients</a>
			</div>
		</div>

		<dl class="stats">
			<div class="stat-card">
				<dt>Active clients</dt>
				<dd>
					<span class="stat-value">{data.stats.activeClients}</span>
					<span class="stat-note">Not archived</span>
				</dd>
			</div>
			<div class="stat-card">
				<dt>Issued invoices</dt>
				<dd>
					<span class="stat-value">{data.stats.issuedInvoices}</span>
					<span class="stat-note">Numbers assigned</span>
				</dd>
			</div>
			<div class="stat-card">
				<dt>Draft invoices</dt>
				<dd>
					<span class="stat-value">{data.stats.draftInvoices}</span>
					<span class="stat-note">Still editable</span>
				</dd>
			</div>
			<div class="stat-card">
				<dt>Voided invoices</dt>
				<dd>
					<span class="stat-value">{data.stats.voidedInvoices}</span>
					<span class="stat-note">Retained for records</span>
				</dd>
			</div>
		</dl>
	</section>

	<section class="panel" aria-labelledby="setup-title">
		<div class="panel-head">
			<div>
				<p class="panel-kicker">Getting started</p>
				<h2 id="setup-title">Business profile</h2>
			</div>
			<span class="badge" class:ready={data.profileReady}>
				{data.profileReady ? 'Ready' : 'Needs setup'}
			</span>
		</div>

		{#if data.profileReady}
			<p class="panel-text">
				Your issuer details are saved. New invoices will copy this profile; editing it later will
				not change invoices you have already issued.
			</p>
		{:else}
			<p class="panel-text">
				New invoices still use the sample issuer details. Add your business name, address, contact
				line, and tax ID so your documents look complete.
			</p>
		{/if}

		<div class="panel-actions">
			<a class="button" href={settingsHref}>
				{data.profileReady ? 'Review settings' : 'Open settings'}
			</a>
			<span class="prefix-note">Invoice prefix <strong>{data.invoicePrefix}</strong></span>
		</div>
	</section>
</div>

<style>
	.page {
		display: grid;
		gap: 30px;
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

	.lede strong {
		color: var(--app-text);
		font-weight: 700;
		overflow-wrap: anywhere;
	}

	.section {
		display: grid;
		gap: 14px;
	}

	.section-head {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 8px 16px;
	}

	.section-links {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 2px 18px;
	}

	.section-link {
		display: inline-flex;
		align-items: center;
		min-height: 36px;
		padding: 4px 2px;
		color: var(--app-link);
		font-size: 12.5px;
		font-weight: 600;
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	h2 {
		margin: 0;
		color: var(--app-text);
		font-size: 12px;
		font-weight: 700;
		letter-spacing: 0.14em;
		text-transform: uppercase;
	}

	.stats {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(175px, 1fr));
		gap: 14px;
		margin: 0;
	}

	.stat-card {
		padding: 18px 20px 17px;
		border: 1px solid var(--app-border);
		border-radius: 14px;
		background: var(--app-surface);
		box-shadow: var(--app-shadow-sm);
	}

	.stat-card dt {
		color: var(--app-muted);
		font-size: 10.5px;
		font-weight: 700;
		letter-spacing: 0.11em;
		text-transform: uppercase;
	}

	.stat-card dd {
		display: flex;
		flex-direction: column;
		gap: 6px;
		margin: 8px 0 0;
	}

	.stat-value {
		color: var(--app-text);
		font-family: var(--font-serif);
		font-size: 2.2rem;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		line-height: 1;
	}

	.stat-note {
		color: var(--app-muted-strong);
		font-size: 12px;
		line-height: 1.45;
	}

	.panel {
		padding: clamp(24px, 3.5vw, 34px);
		border: 1px solid var(--app-border);
		border-radius: 18px;
		background: var(--app-surface);
		box-shadow: var(--app-shadow-md);
	}

	.panel-head {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		justify-content: space-between;
		gap: 12px 16px;
	}

	.panel-kicker {
		margin: 0 0 8px;
		color: var(--app-gold-ink);
		font-size: 10.5px;
		font-weight: 700;
		letter-spacing: 0.15em;
		text-transform: uppercase;
	}

	.panel h2 {
		color: var(--app-text);
		font-family: var(--font-serif);
		font-size: 1.5rem;
		font-weight: 700;
		letter-spacing: -0.02em;
		line-height: 1.2;
		text-transform: none;
	}

	.badge {
		display: inline-flex;
		align-items: center;
		gap: 7px;
		padding: 6px 11px;
		border: 1px solid var(--app-gold-border);
		border-radius: 999px;
		background: var(--app-gold-soft);
		color: var(--app-gold-ink);
		font-size: 11.5px;
		font-weight: 700;
		white-space: nowrap;
	}

	.badge::before {
		content: '';
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: currentColor;
	}

	.badge.ready {
		border-color: var(--app-success-border);
		background: var(--app-success-bg);
		color: var(--app-success-text);
	}

	.panel-text {
		max-width: 62ch;
		margin: 14px 0 0;
		color: var(--app-muted-strong);
		font-size: 14px;
		line-height: 1.65;
		text-wrap: pretty;
	}

	.panel-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px 18px;
		margin-top: 22px;
	}

	.button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-height: 44px;
		padding: 10px 16px;
		border: 1px solid var(--app-primary-border);
		border-radius: 10px;
		background: var(--app-primary);
		box-shadow: var(--app-shadow-sm);
		color: var(--app-primary-text);
		font-size: 13px;
		font-weight: 700;
		text-decoration: none;
		transition:
			background-color 0.15s ease,
			border-color 0.15s ease;
	}

	.button:hover {
		border-color: var(--app-primary-hover);
		background: var(--app-primary-hover);
	}

	.prefix-note {
		color: var(--app-muted-strong);
		font-size: 12.5px;
	}

	.prefix-note strong {
		color: var(--app-text);
		letter-spacing: 0.04em;
	}
</style>
