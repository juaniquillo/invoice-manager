<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { tick } from 'svelte';
	import LanguagePicker from '#lib/components/LanguagePicker.svelte';
	import TemplatePicker from '#lib/components/TemplatePicker.svelte';
	import type { ActionData, PageData } from './$types';

	type FieldName =
		| 'issuerName'
		| 'issuerAddress'
		| 'issuerContact'
		| 'issuerTaxId'
		| 'issuerFooterName'
		| 'invoicePrefix'
		| 'defaultTemplate'
		| 'defaultInvoiceLanguage';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	let saving = $state(false);
	let errorSummary: HTMLDivElement | undefined = $state();

	const emptyErrors: Partial<Record<FieldName, string>> = {};
	const values = $derived(form?.values ?? data.settings);
	const errors = $derived(form?.errors ?? emptyErrors);
	const overviewHref = resolve('/admin');

	function describedBy(hintId: string, errorId: string, hasError: boolean): string {
		return hasError ? `${hintId} ${errorId}` : hintId;
	}
</script>

<svelte:head>
	<title>Business settings · Invoice Manager</title>
</svelte:head>

<div class="page">
	<header class="page-head">
		<p class="kicker">Settings</p>
		<h1 id="settings-title">Business settings</h1>
		<p class="lede">
			These details appear on every new invoice. Issued invoices keep the details they were created
			with.
		</p>
	</header>

	<form
		class="settings-card"
		method="POST"
		aria-labelledby="settings-title"
		use:enhance={() => {
			saving = true;
			return async ({ result, update }) => {
				await update();
				saving = false;
				if (result.type === 'failure') {
					await tick();
					errorSummary?.focus();
				}
			};
		}}
	>
		{#if form?.message}
			{#if form.success}
				<p class="banner banner-success" role="status">{form.message}</p>
			{:else}
				<div class="banner banner-error" role="alert" tabindex="-1" bind:this={errorSummary}>
					<span class="banner-icon" aria-hidden="true">!</span>
					<span>{form.message}</span>
				</div>
			{/if}
		{/if}

		<fieldset class="form-section">
			<legend>Issuer details</legend>
			<p class="section-hint">Shown in the “From” section of your invoices.</p>

			<div class="fields">
				<div class="field field-wide">
					<label for="issuerName">Business or your name</label>
					<p class="hint" id="issuer-name-hint">
						The primary name printed at the top of each invoice.
					</p>
					<input
						id="issuerName"
						name="issuerName"
						type="text"
						autocomplete="organization"
						maxlength="120"
						required
						value={values.issuerName}
						aria-invalid={errors.issuerName ? 'true' : undefined}
						aria-describedby={describedBy(
							'issuer-name-hint',
							'issuer-name-error',
							Boolean(errors.issuerName)
						)}
					/>
					{#if errors.issuerName}
						<p class="field-error" id="issuer-name-error">{errors.issuerName}</p>
					{/if}
				</div>

				<div class="field field-wide">
					<label for="issuerAddress">Address</label>
					<p class="hint" id="issuer-address-hint">
						Street, city, state, and ZIP. Line breaks are preserved.
					</p>
					<textarea
						id="issuerAddress"
						name="issuerAddress"
						rows="3"
						maxlength="300"
						autocomplete="street-address"
						value={values.issuerAddress}
						aria-invalid={errors.issuerAddress ? 'true' : undefined}
						aria-describedby={describedBy(
							'issuer-address-hint',
							'issuer-address-error',
							Boolean(errors.issuerAddress)
						)}></textarea>
					{#if errors.issuerAddress}
						<p class="field-error" id="issuer-address-error">{errors.issuerAddress}</p>
					{/if}
				</div>

				<div class="field">
					<label for="issuerContact">Contact line</label>
					<p class="hint" id="issuer-contact-hint">
						Email, phone, or both. Example: hello@example.com · (787) 555-0100.
					</p>
					<input
						id="issuerContact"
						name="issuerContact"
						type="text"
						maxlength="160"
						spellcheck="false"
						autocapitalize="none"
						value={values.issuerContact}
						aria-invalid={errors.issuerContact ? 'true' : undefined}
						aria-describedby={describedBy(
							'issuer-contact-hint',
							'issuer-contact-error',
							Boolean(errors.issuerContact)
						)}
					/>
					{#if errors.issuerContact}
						<p class="field-error" id="issuer-contact-error">{errors.issuerContact}</p>
					{/if}
				</div>

				<div class="field">
					<label for="issuerTaxId">Tax ID line</label>
					<p class="hint" id="issuer-tax-id-hint">
						For example: EIN / Tax ID: 12-3456789. Leave blank to omit it.
					</p>
					<input
						id="issuerTaxId"
						name="issuerTaxId"
						type="text"
						maxlength="120"
						spellcheck="false"
						value={values.issuerTaxId}
						aria-invalid={errors.issuerTaxId ? 'true' : undefined}
						aria-describedby={describedBy(
							'issuer-tax-id-hint',
							'issuer-tax-id-error',
							Boolean(errors.issuerTaxId)
						)}
					/>
					{#if errors.issuerTaxId}
						<p class="field-error" id="issuer-tax-id-error">{errors.issuerTaxId}</p>
					{/if}
				</div>

				<div class="field field-wide">
					<label for="issuerFooterName">Footer name</label>
					<p class="hint" id="issuer-footer-name-hint">
						Printed in the footer. Leave blank to fall back to your business name.
					</p>
					<input
						id="issuerFooterName"
						name="issuerFooterName"
						type="text"
						maxlength="120"
						value={values.issuerFooterName}
						aria-invalid={errors.issuerFooterName ? 'true' : undefined}
						aria-describedby={describedBy(
							'issuer-footer-name-hint',
							'issuer-footer-name-error',
							Boolean(errors.issuerFooterName)
						)}
					/>
					{#if errors.issuerFooterName}
						<p class="field-error" id="issuer-footer-name-error">{errors.issuerFooterName}</p>
					{/if}
				</div>
			</div>
		</fieldset>

		<fieldset class="form-section">
			<legend>Invoice numbering</legend>
			<p class="section-hint">
				New invoices use this prefix followed by the year and a three-digit sequence. Existing
				numbers do not change.
			</p>

			<div class="fields">
				<div class="field field-prefix">
					<label for="invoicePrefix">Invoice prefix</label>
					<p class="hint" id="invoice-prefix-hint">
						2–10 letters or digits. For example: JQ-2026-001.
					</p>
					<input
						id="invoicePrefix"
						name="invoicePrefix"
						type="text"
						class="prefix-input"
						minlength="2"
						maxlength="10"
						pattern={'[A-Za-z0-9]{2,10}'}
						autocapitalize="characters"
						spellcheck="false"
						required
						value={values.invoicePrefix}
						aria-invalid={errors.invoicePrefix ? 'true' : undefined}
						aria-describedby={describedBy(
							'invoice-prefix-hint',
							'invoice-prefix-error',
							Boolean(errors.invoicePrefix)
						)}
					/>
					{#if errors.invoicePrefix}
						<p class="field-error" id="invoice-prefix-error">{errors.invoicePrefix}</p>
					{/if}
				</div>
			</div>
		</fieldset>

		<fieldset class="form-section">
			<legend id="default-template-legend">Default invoice template</legend>
			<p class="section-hint" id="default-template-hint">
				Used for new drafts. You can change it on any draft before issuing; issued invoices keep the
				template they were issued with.
			</p>

			<TemplatePicker
				name="defaultTemplate"
				value={values.defaultTemplate}
				labelledby="default-template-legend"
				describedby={errors.defaultTemplate
					? 'default-template-hint default-template-error'
					: 'default-template-hint'}
			/>
			{#if errors.defaultTemplate}
				<p class="field-error" id="default-template-error">{errors.defaultTemplate}</p>
			{/if}
		</fieldset>

		<fieldset class="form-section">
			<legend id="default-language-legend">Default invoice language</legend>
			<p class="section-hint" id="default-language-hint">
				Used for new drafts. You can change it on any draft before issuing; issued invoices keep
				their language. Only invoice labels and dates are translated—your typed line items and notes
				stay exactly as entered.
			</p>

			<LanguagePicker
				name="defaultInvoiceLanguage"
				value={values.defaultInvoiceLanguage}
				labelledby="default-language-legend"
				describedby={errors.defaultInvoiceLanguage
					? 'default-language-hint default-language-error'
					: 'default-language-hint'}
			/>
			{#if errors.defaultInvoiceLanguage}
				<p class="field-error" id="default-language-error">{errors.defaultInvoiceLanguage}</p>
			{/if}
		</fieldset>

		<div class="form-actions">
			<button type="submit" class="save-button" disabled={saving}>
				{saving ? 'Saving…' : 'Save settings'}
			</button>
			<a class="back-link" href={overviewHref}>Back to overview</a>
		</div>
	</form>
</div>

<style>
	.page {
		display: grid;
		gap: 26px;
		max-width: 860px;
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

	.settings-card {
		display: flex;
		flex-direction: column;
		gap: 28px;
		padding: clamp(22px, 4vw, 36px);
		border: 1px solid var(--app-border);
		border-radius: 18px;
		background: var(--app-surface);
		box-shadow: var(--app-shadow-md);
	}

	.banner {
		display: flex;
		align-items: flex-start;
		gap: 10px;
		margin: 0;
		padding: 11px 14px;
		border-radius: 10px;
		font-size: 13.5px;
		line-height: 1.5;
	}

	.banner-success {
		border: 1px solid var(--app-success-border);
		background: var(--app-success-bg);
		color: var(--app-success-text);
	}

	.banner-error {
		border: 1px solid var(--app-danger-border);
		background: var(--app-danger-bg);
		color: var(--app-danger-text);
	}

	.banner-error:focus-visible {
		outline: 3px solid var(--app-focus);
		outline-offset: 3px;
	}

	.banner-icon {
		display: grid;
		flex: none;
		place-items: center;
		width: 20px;
		height: 20px;
		margin-top: 1px;
		border-radius: 50%;
		background: #b42318;
		color: var(--app-primary-text);
		font-size: 12px;
		font-weight: 800;
		line-height: 1;
	}

	.form-section {
		min-width: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}

	.form-section + .form-section {
		padding-top: 28px;
		border-top: 1px solid var(--app-border);
	}

	legend {
		padding: 0;
		color: var(--app-text);
		font-family: var(--font-serif);
		font-size: 1.4rem;
		font-weight: 700;
		letter-spacing: -0.02em;
		line-height: 1.2;
	}

	.section-hint {
		margin: 6px 0 0;
		color: var(--app-muted-strong);
		font-size: 12.5px;
		line-height: 1.55;
		text-wrap: pretty;
	}

	.fields {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 18px 20px;
		margin-top: 18px;
	}

	.field {
		display: grid;
		align-content: start;
		gap: 6px;
		min-width: 0;
	}

	.field-wide {
		grid-column: 1 / -1;
	}

	.field-prefix {
		max-width: 18rem;
	}

	label {
		color: var(--app-text);
		font-size: 13px;
		font-weight: 600;
	}

	.hint {
		margin: 0 0 2px;
		color: var(--app-muted-strong);
		font-size: 12px;
		line-height: 1.5;
	}

	input,
	textarea {
		width: 100%;
		min-height: 48px;
		padding: 10px 13px;
		border: 1px solid var(--app-border-strong);
		border-radius: 10px;
		background: var(--app-surface);
		color: var(--app-ink);
		font: inherit;
		font-size: 1rem;
		line-height: 1.5;
		transition:
			border-color 0.15s ease,
			box-shadow 0.15s ease;
	}

	textarea {
		min-height: 96px;
		resize: vertical;
	}

	input:hover,
	textarea:hover {
		border-color: var(--app-border-hover);
	}

	input:focus,
	textarea:focus {
		border-color: var(--app-primary);
	}

	input[aria-invalid='true'],
	textarea[aria-invalid='true'] {
		border-color: var(--app-danger-text);
	}

	.prefix-input {
		font-weight: 600;
		letter-spacing: 0.06em;
		text-transform: uppercase;
	}

	.field-error {
		margin: 0;
		color: var(--app-danger-text);
		font-size: 12.5px;
		font-weight: 600;
		line-height: 1.45;
	}

	.form-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px 18px;
		padding-top: 24px;
		border-top: 1px solid var(--app-border);
	}

	.save-button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-height: 46px;
		padding: 11px 18px;
		border: 1px solid var(--app-primary-border);
		border-radius: 10px;
		background: var(--app-primary);
		box-shadow: var(--app-shadow-sm);
		color: var(--app-primary-text);
		font: inherit;
		font-size: 13.5px;
		font-weight: 700;
		cursor: pointer;
		transition:
			background-color 0.15s ease,
			border-color 0.15s ease;
	}

	.save-button:hover:not(:disabled) {
		border-color: var(--app-primary-hover);
		background: var(--app-primary-hover);
	}

	.save-button:disabled {
		opacity: 0.72;
		cursor: progress;
	}

	.back-link {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		padding: 4px 2px;
		color: var(--app-link);
		font-size: 13px;
		font-weight: 600;
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	@media (max-width: 700px) {
		.fields {
			grid-template-columns: 1fr;
		}

		.field-wide {
			grid-column: auto;
		}
	}
</style>
