<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { tick } from 'svelte';
	import { CLIENT_LIMITS, type ClientFormErrors, type ClientFormValues } from '../clients';

	let {
		values,
		errors,
		message = '',
		submitLabel
	}: {
		values: ClientFormValues;
		errors: ClientFormErrors;
		message?: string;
		submitLabel: string;
	} = $props();

	let saving = $state(false);
	let errorSummary: HTMLDivElement | undefined = $state();

	const clientsHref = resolve('/admin/clients');

	function describedBy(hintId: string, errorId: string, hasError: boolean): string {
		return hasError ? `${hintId} ${errorId}` : hintId;
	}
</script>

<form
	class="client-form"
	method="POST"
	action="?/save"
	aria-labelledby="client-form-title"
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
	{#if message}
		<div class="banner banner-error" role="alert" tabindex="-1" bind:this={errorSummary}>
			<span class="banner-icon" aria-hidden="true">!</span>
			<span>{message}</span>
		</div>
	{/if}

	<div class="fields">
		<div class="field field-wide">
			<label for="name">Contact name</label>
			<p class="hint" id="name-hint">
				The person you work with. Appears first in the invoice’s “Bill to” section.
			</p>
			<input
				id="name"
				name="name"
				type="text"
				autocomplete="name"
				maxlength={CLIENT_LIMITS.name}
				required
				value={values.name}
				aria-invalid={errors.name ? 'true' : undefined}
				aria-describedby={describedBy('name-hint', 'name-error', Boolean(errors.name))}
			/>
			{#if errors.name}
				<p class="field-error" id="name-error">{errors.name}</p>
			{/if}
		</div>

		<div class="field">
			<label for="company">Company</label>
			<p class="hint" id="company-hint">Business or organization name. Optional.</p>
			<input
				id="company"
				name="company"
				type="text"
				autocomplete="organization"
				maxlength={CLIENT_LIMITS.company}
				value={values.company}
				aria-invalid={errors.company ? 'true' : undefined}
				aria-describedby={describedBy('company-hint', 'company-error', Boolean(errors.company))}
			/>
			{#if errors.company}
				<p class="field-error" id="company-error">{errors.company}</p>
			{/if}
		</div>

		<div class="field">
			<label for="email">Email</label>
			<p class="hint" id="email-hint">Used for invoices and receipts. Optional.</p>
			<input
				id="email"
				name="email"
				type="email"
				autocomplete="email"
				inputmode="email"
				spellcheck="false"
				autocapitalize="none"
				maxlength={CLIENT_LIMITS.email}
				value={values.email}
				aria-invalid={errors.email ? 'true' : undefined}
				aria-describedby={describedBy('email-hint', 'email-error', Boolean(errors.email))}
			/>
			{#if errors.email}
				<p class="field-error" id="email-error">{errors.email}</p>
			{/if}
		</div>

		<div class="field field-wide">
			<label for="address">Address</label>
			<p class="hint" id="address-hint">
				Street, city, state, and ZIP. Line breaks are preserved. Optional.
			</p>
			<textarea
				id="address"
				name="address"
				rows="3"
				autocomplete="street-address"
				maxlength={CLIENT_LIMITS.address}
				value={values.address}
				aria-invalid={errors.address ? 'true' : undefined}
				aria-describedby={describedBy('address-hint', 'address-error', Boolean(errors.address))}
			></textarea>
			{#if errors.address}
				<p class="field-error" id="address-error">{errors.address}</p>
			{/if}
		</div>
	</div>

	<div class="form-actions">
		<button type="submit" class="save-button" disabled={saving}>
			{saving ? 'Saving…' : submitLabel}
		</button>
		<a class="cancel-link" href={clientsHref}>Cancel</a>
	</div>
</form>

<style>
	.client-form {
		display: flex;
		flex-direction: column;
		gap: 28px;
		padding: clamp(22px, 4vw, 36px);
		border: 1px solid rgb(20 33 61 / 8%);
		border-radius: 18px;
		background: var(--white);
		box-shadow: 0 18px 46px rgb(20 33 61 / 9%);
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

	.banner-error {
		border: 1px solid #f2b8b5;
		background: #fef3f2;
		color: #912018;
	}

	.banner-error:focus-visible {
		outline: 3px solid var(--focus);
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
		color: var(--white);
		font-size: 12px;
		font-weight: 800;
		line-height: 1;
	}

	.fields {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 18px 20px;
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

	label {
		color: var(--navy);
		font-size: 13px;
		font-weight: 600;
	}

	.hint {
		margin: 0 0 2px;
		color: var(--muted-strong);
		font-size: 12px;
		line-height: 1.5;
	}

	input,
	textarea {
		width: 100%;
		min-height: 48px;
		padding: 10px 13px;
		border: 1px solid #7d8a9e;
		border-radius: 10px;
		background: var(--white);
		color: var(--ink);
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
		border-color: #5f6e86;
	}

	input:focus,
	textarea:focus {
		border-color: var(--navy);
	}

	input[aria-invalid='true'],
	textarea[aria-invalid='true'] {
		border-color: #b42318;
	}

	.field-error {
		margin: 0;
		color: #b42318;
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
		border-top: 1px solid var(--line);
	}

	.save-button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-height: 46px;
		padding: 11px 18px;
		border: 1px solid var(--navy);
		border-radius: 10px;
		background: var(--navy);
		box-shadow: 0 8px 18px rgb(20 33 61 / 15%);
		color: var(--white);
		font: inherit;
		font-size: 13.5px;
		font-weight: 700;
		cursor: pointer;
		transition:
			background-color 0.15s ease,
			border-color 0.15s ease;
	}

	.save-button:hover:not(:disabled) {
		border-color: #1b2e55;
		background: #1b2e55;
	}

	.save-button:disabled {
		opacity: 0.72;
		cursor: progress;
	}

	.cancel-link {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		padding: 4px 2px;
		color: var(--navy-soft);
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
