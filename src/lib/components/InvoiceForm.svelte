<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { tick, untrack } from 'svelte';
	import LanguagePicker from './LanguagePicker.svelte';
	import TemplatePicker from './TemplatePicker.svelte';
	import {
		INVOICE_LIMITS,
		MAX_TOTAL_CENTS,
		calculateLineAmountCents,
		calculateTaxCents,
		formatMoney,
		formatTaxRateBps,
		parsePriceCents,
		parseQuantityMilli,
		parseTaxRateBps,
		type InvoiceClientOption,
		type InvoiceFormErrors,
		type InvoiceFormValues,
		type InvoiceItemFormErrors,
		type InvoiceItemFormValues
	} from '../invoices';

	interface EditorItem extends InvoiceItemFormValues {
		key: number;
	}

	let {
		values,
		errors,
		clients,
		message = '',
		success = false,
		submitLabel
	}: {
		values: InvoiceFormValues;
		errors: InvoiceFormErrors;
		clients: InvoiceClientOption[];
		message?: string;
		success?: boolean;
		submitLabel: string;
	} = $props();

	const invoicesHref = resolve('/admin/invoices');

	let saving = $state(false);
	let errorSummary: HTMLDivElement | undefined = $state();

	let nextKey = 0;
	function makeEditorItems(source: InvoiceItemFormValues[]): EditorItem[] {
		return source.map((item) => ({ ...item, key: nextKey++ }));
	}

	// These editable copies start from the page values, then resync when the server responds.
	let items = $state<EditorItem[]>(makeEditorItems(untrack(() => values.items)));
	let clientId = $state(untrack(() => values.clientId));
	let statusLabel = $state(untrack(() => values.statusLabel));
	let issueDate = $state(untrack(() => values.issueDate));
	let dueDateLabel = $state(untrack(() => values.dueDateLabel));
	let taxMode = $state<'none' | 'tax'>(untrack(() => values.taxMode));
	let taxRate = $state(untrack(() => values.taxRate));
	let terms = $state(untrack(() => values.terms));
	let paymentInstructions = $state(untrack(() => values.paymentInstructions));
	let notes = $state(untrack(() => values.notes));
	let balanceEnabled = $state(untrack(() => values.balanceEnabled));
	let balanceLabel = $state(untrack(() => values.balanceLabel));
	let balanceAmount = $state(untrack(() => values.balanceAmount));
	let itemErrors = $state<Record<number, InvoiceItemFormErrors>>(
		untrack(() => errors.itemErrors ?? {})
	);

	let lastValues = untrack(() => values);
	let lastErrors = untrack(() => errors);
	$effect(() => {
		if (values !== lastValues) {
			lastValues = values;
			items = makeEditorItems(values.items);
			clientId = values.clientId;
			statusLabel = values.statusLabel;
			issueDate = values.issueDate;
			dueDateLabel = values.dueDateLabel;
			taxMode = values.taxMode;
			taxRate = values.taxRate;
			terms = values.terms;
			paymentInstructions = values.paymentInstructions;
			notes = values.notes;
			balanceEnabled = values.balanceEnabled;
			balanceLabel = values.balanceLabel;
			balanceAmount = values.balanceAmount;
		}
		if (errors !== lastErrors) {
			lastErrors = errors;
			itemErrors = errors.itemErrors ?? {};
		}
	});

	async function addItem() {
		if (items.length >= INVOICE_LIMITS.itemCount) return;
		const key = nextKey++;
		items.push({
			key,
			title: '',
			description: '',
			quantity: '1',
			unitPrice: ''
		});
		await tick();
		document.getElementById(`item-${key}-title`)?.focus();
	}

	function removeItem(index: number) {
		if (items.length <= 1) return;
		items.splice(index, 1);

		const remainingErrors: Record<number, InvoiceItemFormErrors> = {};
		for (const key of Object.keys(itemErrors)) {
			const errorIndex = Number(key);
			if (errorIndex === index) continue;
			remainingErrors[errorIndex > index ? errorIndex - 1 : errorIndex] = itemErrors[errorIndex];
		}
		itemErrors = remainingErrors;
	}

	const linePreviews = $derived(
		items.map((item) => {
			const quantityMilli = parseQuantityMilli(item.quantity);
			const unitPriceCents = parsePriceCents(item.unitPrice);
			const amountCents =
				quantityMilli !== null && quantityMilli > 0 && unitPriceCents !== null
					? calculateLineAmountCents(quantityMilli, unitPriceCents)
					: null;
			return { amountCents };
		})
	);

	const subtotalCents = $derived.by(() => {
		if (items.length === 0) return 0;
		let subtotal = 0;
		for (const line of linePreviews) {
			if (line.amountCents === null) return null;
			subtotal += line.amountCents;
			if (!Number.isSafeInteger(subtotal) || subtotal > MAX_TOTAL_CENTS) return null;
		}
		return subtotal;
	});

	const parsedTaxRateBps = $derived(taxMode === 'tax' ? parseTaxRateBps(taxRate) : null);
	const taxPreviewCents = $derived.by(() => {
		if (subtotalCents === null) return null;
		if (taxMode === 'none') return 0;
		if (parsedTaxRateBps === null || parsedTaxRateBps <= 0) return null;
		const tax = calculateTaxCents(subtotalCents, parsedTaxRateBps);
		if (!Number.isSafeInteger(tax) || tax > MAX_TOTAL_CENTS) return null;
		if (subtotalCents + tax > MAX_TOTAL_CENTS) return null;
		return tax;
	});
	const totalPreviewCents = $derived(
		subtotalCents !== null && taxPreviewCents !== null ? subtotalCents + taxPreviewCents : null
	);
	const taxLineLabel = $derived(
		taxMode === 'tax' && parsedTaxRateBps !== null && parsedTaxRateBps > 0
			? `Tax (IVU) · ${formatTaxRateBps(parsedTaxRateBps)}%`
			: 'Tax (IVU)'
	);
	const taxPreviewText = $derived(
		taxMode === 'none'
			? 'Not included'
			: taxPreviewCents === null
				? '—'
				: formatMoney(taxPreviewCents)
	);

	function describedBy(hintId: string, errorId: string, hasError: boolean): string {
		return hasError ? `${hintId} ${errorId}` : hintId;
	}

	function clientLabel(client: InvoiceClientOption): string {
		let label = client.name;
		if (client.company) label += ` — ${client.company}`;
		if (client.archived) label += ' (archived)';
		return label;
	}
</script>

<form
	class="invoice-form"
	method="POST"
	action="?/save"
	aria-labelledby="invoice-form-title"
	use:enhance={() => {
		saving = true;
		return async ({ result, update }) => {
			await update({ reset: false });
			saving = false;
			if (result.type === 'failure') {
				await tick();
				errorSummary?.focus();
			}
		};
	}}
>
	{#if message}
		{#if success}
			<p class="banner banner-success" role="status">{message}</p>
		{:else}
			<div class="banner banner-error" role="alert" tabindex="-1" bind:this={errorSummary}>
				<span class="banner-icon" aria-hidden="true">!</span>
				<span>{message}</span>
			</div>
		{/if}
	{/if}

	<fieldset class="form-section">
		<legend>Invoice details</legend>
		<p class="section-hint">
			Who this draft is for, the dates printed on it, and an optional label.
		</p>

		<div class="fields">
			<div class="field field-wide">
				<label for="clientId">Client</label>
				<p class="hint" id="clientId-hint">
					Choose an active client. An archived client appears only when this draft is already linked
					to it.
				</p>
				<select
					id="clientId"
					name="clientId"
					required
					bind:value={clientId}
					aria-invalid={errors.clientId ? 'true' : undefined}
					aria-describedby={describedBy(
						'clientId-hint',
						'clientId-error',
						Boolean(errors.clientId)
					)}
				>
					<option value="" disabled>Select a client</option>
					{#each clients as client (client.id)}
						<option value={String(client.id)}>{clientLabel(client)}</option>
					{/each}
				</select>
				{#if errors.clientId}
					<p class="field-error" id="clientId-error">{errors.clientId}</p>
				{/if}
			</div>

			<div class="field">
				<label for="statusLabel">Status label</label>
				<p class="hint" id="statusLabel-hint">
					Optional. Shown with the invoice, for example Deposit · 50%.
				</p>
				<input
					id="statusLabel"
					name="statusLabel"
					type="text"
					maxlength={INVOICE_LIMITS.statusLabel}
					bind:value={statusLabel}
					aria-invalid={errors.statusLabel ? 'true' : undefined}
					aria-describedby={describedBy(
						'statusLabel-hint',
						'statusLabel-error',
						Boolean(errors.statusLabel)
					)}
				/>
				{#if errors.statusLabel}
					<p class="field-error" id="statusLabel-error">{errors.statusLabel}</p>
				{/if}
			</div>

			<div class="field">
				<label for="issueDate">Issue date</label>
				<p class="hint" id="issueDate-hint">The date printed on the invoice.</p>
				<input
					id="issueDate"
					name="issueDate"
					type="date"
					required
					bind:value={issueDate}
					aria-invalid={errors.issueDate ? 'true' : undefined}
					aria-describedby={describedBy(
						'issueDate-hint',
						'issueDate-error',
						Boolean(errors.issueDate)
					)}
				/>
				{#if errors.issueDate}
					<p class="field-error" id="issueDate-error">{errors.issueDate}</p>
				{/if}
			</div>

			<div class="field">
				<label for="dueDateLabel">Due date text</label>
				<p class="hint" id="dueDateLabel-hint">
					Free text, for example Due on receipt or December 31, 2026.
				</p>
				<input
					id="dueDateLabel"
					name="dueDateLabel"
					type="text"
					maxlength={INVOICE_LIMITS.dueDateLabel}
					required
					bind:value={dueDateLabel}
					aria-invalid={errors.dueDateLabel ? 'true' : undefined}
					aria-describedby={describedBy(
						'dueDateLabel-hint',
						'dueDateLabel-error',
						Boolean(errors.dueDateLabel)
					)}
				/>
				{#if errors.dueDateLabel}
					<p class="field-error" id="dueDateLabel-error">{errors.dueDateLabel}</p>
				{/if}
			</div>

			<div class="field">
				<span class="field-label">Currency</span>
				<p class="fixed-value">USD</p>
				<p class="hint">All amounts on this invoice are in US dollars.</p>
			</div>

			<div class="field field-wide">
				<span class="field-label" id="template-label">Invoice template</span>
				<p class="hint" id="template-hint">
					Changes the layout and typography. You can switch templates until this invoice is issued.
				</p>
				<TemplatePicker
					name="template"
					value={values.template}
					labelledby="template-label"
					describedby={errors.template ? 'template-hint template-error' : 'template-hint'}
				/>
				{#if errors.template}
					<p class="field-error" id="template-error">{errors.template}</p>
				{/if}
			</div>

			<div class="field field-wide">
				<span class="field-label" id="language-label">Invoice language</span>
				<p class="hint" id="language-hint">
					Translates invoice labels and dates. Line items, terms, payment instructions, and notes
					stay exactly as you type them.
				</p>
				<LanguagePicker
					name="language"
					value={values.language}
					labelledby="language-label"
					describedby={errors.language ? 'language-hint language-error' : 'language-hint'}
				/>
				{#if errors.language}
					<p class="field-error" id="language-error">{errors.language}</p>
				{/if}
			</div>
		</div>
	</fieldset>

	<fieldset class="form-section" aria-describedby="items-hint">
		<legend>Line items</legend>
		<p class="section-hint" id="items-hint">
			Add each service or product on its own line. Quantities allow up to three decimals and unit
			prices up to two.
		</p>

		{#if errors.items}
			<p class="field-error items-error" id="items-error" role="alert">{errors.items}</p>
		{/if}

		{#if items.length === 0}
			<p class="items-empty">No line items yet. Add the first one below.</p>
		{/if}

		<div class="items">
			{#each items as item, index (item.key)}
				{@const line = linePreviews[index]}
				{@const itemError = itemErrors[index] ?? {}}
				<fieldset class="item-card">
					<legend class="visually-hidden">Line item {index + 1}</legend>

					<div class="item-head">
						<span class="item-number">Item {index + 1}</span>
						<button
							type="button"
							class="remove-button"
							onclick={() => removeItem(index)}
							disabled={items.length <= 1}
							title={items.length <= 1 ? 'An invoice needs at least one line item.' : undefined}
						>
							Remove
						</button>
					</div>

					<div class="item-grid">
						<div class="field item-title">
							<label for={`item-${item.key}-title`}>Item or service</label>
							<input
								id={`item-${item.key}-title`}
								name="itemTitle"
								type="text"
								maxlength={INVOICE_LIMITS.itemTitle}
								placeholder="e.g. Website redesign"
								required
								bind:value={items[index].title}
								aria-invalid={itemError.title ? 'true' : undefined}
								aria-describedby={itemError.title ? `item-${item.key}-title-error` : undefined}
							/>
							{#if itemError.title}
								<p class="field-error" id={`item-${item.key}-title-error`}>{itemError.title}</p>
							{/if}
						</div>

						<div class="field item-description">
							<label for={`item-${item.key}-description`}>Description</label>
							<textarea
								id={`item-${item.key}-description`}
								name="itemDescription"
								rows="2"
								maxlength={INVOICE_LIMITS.itemDescription}
								placeholder="Optional details shown under the title"
								bind:value={items[index].description}
								aria-invalid={itemError.description ? 'true' : undefined}
								aria-describedby={itemError.description
									? `item-${item.key}-description-error`
									: undefined}></textarea>
							{#if itemError.description}
								<p class="field-error" id={`item-${item.key}-description-error`}>
									{itemError.description}
								</p>
							{/if}
						</div>

						<div class="field item-qty">
							<label for={`item-${item.key}-quantity`}>Qty</label>
							<input
								id={`item-${item.key}-quantity`}
								name="itemQuantity"
								type="text"
								inputmode="decimal"
								maxlength={INVOICE_LIMITS.quantityChars}
								placeholder="1"
								required
								bind:value={items[index].quantity}
								aria-invalid={itemError.quantity ? 'true' : undefined}
								aria-describedby={itemError.quantity
									? `item-${item.key}-quantity-error`
									: undefined}
							/>
							{#if itemError.quantity}
								<p class="field-error" id={`item-${item.key}-quantity-error`}>
									{itemError.quantity}
								</p>
							{/if}
						</div>

						<div class="field item-price">
							<label for={`item-${item.key}-price`}>Unit price (USD)</label>
							<input
								id={`item-${item.key}-price`}
								name="itemUnitPrice"
								type="text"
								inputmode="decimal"
								maxlength={INVOICE_LIMITS.unitPriceChars}
								placeholder="0.00"
								required
								bind:value={items[index].unitPrice}
								aria-invalid={itemError.unitPrice ? 'true' : undefined}
								aria-describedby={itemError.unitPrice ? `item-${item.key}-price-error` : undefined}
							/>
							{#if itemError.unitPrice}
								<p class="field-error" id={`item-${item.key}-price-error`}>
									{itemError.unitPrice}
								</p>
							{/if}
						</div>

						<div class="item-amount">
							<span class="amount-label">Amount</span>
							<span class="amount-value">
								{line.amountCents === null ? '—' : formatMoney(line.amountCents)}
							</span>
						</div>
					</div>
				</fieldset>
			{/each}
		</div>

		<button
			type="button"
			class="add-button"
			onclick={addItem}
			disabled={items.length >= INVOICE_LIMITS.itemCount}
		>
			{items.length >= INVOICE_LIMITS.itemCount ? 'Item limit reached' : '+ Add item'}
		</button>
	</fieldset>

	<fieldset class="form-section">
		<legend>Tax (IVU)</legend>
		<p class="section-hint">
			Keep tax out of the invoice, or apply a percentage to the line-item subtotal.
		</p>

		<div class="fields">
			<div class="field">
				<label for="taxMode">Tax treatment</label>
				<p class="hint" id="taxMode-hint">
					Puerto Rico IVU is 11.5%. Choose “Add tax” to enter a rate.
				</p>
				<select id="taxMode" name="taxMode" bind:value={taxMode} aria-describedby="taxMode-hint">
					<option value="none">No tax — IVU not included</option>
					<option value="tax">Add tax — apply a rate to the subtotal</option>
				</select>
			</div>

			{#if taxMode === 'tax'}
				<div class="field">
					<label for="taxRate">Tax rate (%)</label>
					<p class="hint" id="taxRate-hint">
						Enter the percentage only. For example, 11.5 for IVU.
					</p>
					<input
						id="taxRate"
						name="taxRate"
						type="text"
						inputmode="decimal"
						maxlength={INVOICE_LIMITS.taxRateChars}
						placeholder="e.g. 11.5"
						bind:value={taxRate}
						aria-invalid={errors.taxRate ? 'true' : undefined}
						aria-describedby={describedBy('taxRate-hint', 'taxRate-error', Boolean(errors.taxRate))}
					/>
					{#if errors.taxRate}
						<p class="field-error" id="taxRate-error">{errors.taxRate}</p>
					{/if}
				</div>
			{/if}
		</div>

		<div class="totals-preview" aria-label="Draft totals preview">
			<dl>
				<div>
					<dt>Subtotal</dt>
					<dd>{subtotalCents === null ? '—' : formatMoney(subtotalCents)}</dd>
				</div>
				<div>
					<dt>{taxLineLabel}</dt>
					<dd>{taxPreviewText}</dd>
				</div>
				<div class="total-row">
					<dt>Total</dt>
					<dd>{totalPreviewCents === null ? '—' : formatMoney(totalPreviewCents)}</dd>
				</div>
			</dl>
			<p class="preview-note">Preview only. Totals are recalculated and saved by the server.</p>
		</div>
	</fieldset>

	<fieldset class="form-section">
		<legend>Balance reminder</legend>
		<p class="section-hint">
			Optional. Adds a labelled amount below the invoice total, such as a balance due later. It does
			not change the total.
		</p>

		<label class="checkbox-field" for="balanceEnabled">
			<input
				id="balanceEnabled"
				name="balanceEnabled"
				type="checkbox"
				bind:checked={balanceEnabled}
			/>
			<span class="checkbox-text">
				<strong>Show a balance reminder on this invoice</strong>
				<span class="hint">You can add or change it later while the invoice is still a draft.</span>
			</span>
		</label>

		{#if balanceEnabled}
			<div class="fields balance-fields">
				<div class="field">
					<label for="balanceLabel">Balance label</label>
					<p class="hint" id="balanceLabel-hint">For example: Balance upon acceptance.</p>
					<input
						id="balanceLabel"
						name="balanceLabel"
						type="text"
						maxlength={INVOICE_LIMITS.balanceLabel}
						bind:value={balanceLabel}
						aria-invalid={errors.balanceLabel ? 'true' : undefined}
						aria-describedby={describedBy(
							'balanceLabel-hint',
							'balanceLabel-error',
							Boolean(errors.balanceLabel)
						)}
					/>
					{#if errors.balanceLabel}
						<p class="field-error" id="balanceLabel-error">{errors.balanceLabel}</p>
					{/if}
				</div>

				<div class="field">
					<label for="balanceAmount">Balance amount (USD)</label>
					<p class="hint" id="balanceAmount-hint">Cannot be more than the invoice total.</p>
					<input
						id="balanceAmount"
						name="balanceAmount"
						type="text"
						inputmode="decimal"
						maxlength={INVOICE_LIMITS.unitPriceChars}
						placeholder="0.00"
						bind:value={balanceAmount}
						aria-invalid={errors.balanceAmount ? 'true' : undefined}
						aria-describedby={describedBy(
							'balanceAmount-hint',
							'balanceAmount-error',
							Boolean(errors.balanceAmount)
						)}
					/>
					{#if errors.balanceAmount}
						<p class="field-error" id="balanceAmount-error">{errors.balanceAmount}</p>
					{/if}
				</div>
			</div>
		{/if}
	</fieldset>

	<fieldset class="form-section">
		<legend>Terms, payment, and notes</legend>
		<p class="section-hint">
			Optional text printed below the line items. Line breaks are preserved.
		</p>

		<div class="fields">
			<div class="field">
				<label for="terms">Terms</label>
				<p class="hint" id="terms-hint">Payment schedule or conditions.</p>
				<textarea
					id="terms"
					name="terms"
					rows="4"
					maxlength={INVOICE_LIMITS.terms}
					bind:value={terms}
					aria-invalid={errors.terms ? 'true' : undefined}
					aria-describedby={describedBy('terms-hint', 'terms-error', Boolean(errors.terms))}
				></textarea>
				{#if errors.terms}
					<p class="field-error" id="terms-error">{errors.terms}</p>
				{/if}
			</div>

			<div class="field">
				<label for="paymentInstructions">Payment instructions</label>
				<p class="hint" id="paymentInstructions-hint">How the client should pay you.</p>
				<textarea
					id="paymentInstructions"
					name="paymentInstructions"
					rows="4"
					maxlength={INVOICE_LIMITS.paymentInstructions}
					bind:value={paymentInstructions}
					aria-invalid={errors.paymentInstructions ? 'true' : undefined}
					aria-describedby={describedBy(
						'paymentInstructions-hint',
						'paymentInstructions-error',
						Boolean(errors.paymentInstructions)
					)}></textarea>
				{#if errors.paymentInstructions}
					<p class="field-error" id="paymentInstructions-error">{errors.paymentInstructions}</p>
				{/if}
			</div>

			<div class="field field-wide">
				<label for="notes">Notes</label>
				<p class="hint" id="notes-hint">A short closing note for the client.</p>
				<textarea
					id="notes"
					name="notes"
					rows="3"
					maxlength={INVOICE_LIMITS.notes}
					bind:value={notes}
					aria-invalid={errors.notes ? 'true' : undefined}
					aria-describedby={describedBy('notes-hint', 'notes-error', Boolean(errors.notes))}
				></textarea>
				{#if errors.notes}
					<p class="field-error" id="notes-error">{errors.notes}</p>
				{/if}
			</div>
		</div>
	</fieldset>

	<div class="form-actions">
		<button type="submit" class="save-button" disabled={saving}>
			{saving ? 'Saving…' : submitLabel}
		</button>
		<button type="submit" class="preview-button" name="intent" value="preview" disabled={saving}>
			Save &amp; preview
		</button>
		<a class="cancel-link" href={invoicesHref}>Cancel</a>
		<span class="unnumbered-note">Drafts stay unnumbered until issued.</span>
	</div>
</form>

<style>
	.invoice-form {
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
		font-weight: 600;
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
		color: #ffffff;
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
		max-width: 70ch;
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

	label,
	.field-label {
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
	select,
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

	select {
		cursor: pointer;
	}

	textarea {
		min-height: 96px;
		resize: vertical;
	}

	input:hover,
	select:hover,
	textarea:hover {
		border-color: var(--app-border-hover);
	}

	input:focus,
	select:focus,
	textarea:focus {
		border-color: var(--app-text);
	}

	input[aria-invalid='true'],
	select[aria-invalid='true'],
	textarea[aria-invalid='true'] {
		border-color: var(--app-danger-text);
	}

	input::placeholder,
	textarea::placeholder {
		color: var(--app-placeholder);
	}

	.fixed-value {
		display: flex;
		align-items: center;
		min-height: 48px;
		margin: 0;
		padding: 10px 13px;
		border: 1px solid var(--app-border);
		border-radius: 10px;
		background: var(--app-surface-soft);
		color: var(--app-text);
		font-size: 1rem;
		font-weight: 700;
		letter-spacing: 0.04em;
	}

	.field-error {
		margin: 0;
		color: var(--app-danger-text);
		font-size: 12.5px;
		font-weight: 600;
		line-height: 1.45;
	}

	.items {
		display: grid;
		gap: 14px;
		margin-top: 18px;
	}

	.items-error {
		margin-top: 12px;
	}

	.items-empty {
		margin: 18px 0 0;
		padding: 18px;
		border: 1px dashed var(--app-border-strong);
		border-radius: 12px;
		background: var(--app-surface-soft);
		color: var(--app-muted-strong);
		font-size: 13px;
		text-align: center;
	}

	.item-card {
		min-width: 0;
		margin: 0;
		padding: 14px 16px 16px;
		border: 1px solid var(--app-border);
		border-radius: 14px;
		background: var(--app-surface-soft);
	}

	.item-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		margin-bottom: 10px;
	}

	.item-number {
		color: var(--app-gold-ink);
		font-size: 10.5px;
		font-weight: 700;
		letter-spacing: 0.13em;
		text-transform: uppercase;
	}

	.remove-button {
		min-height: 34px;
		padding: 4px 9px;
		border: 1px solid transparent;
		border-radius: 8px;
		background: transparent;
		color: var(--app-danger-text);
		font: inherit;
		font-size: 12px;
		font-weight: 600;
		text-decoration: underline;
		text-underline-offset: 3px;
		cursor: pointer;
	}

	.remove-button:hover:not(:disabled) {
		border-color: var(--app-danger-border);
		background: var(--app-danger-bg);
	}

	.remove-button:disabled {
		color: var(--app-muted);
		text-decoration: none;
		cursor: not-allowed;
	}

	.item-grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1.35fr) 92px 138px 126px;
		align-items: start;
		gap: 12px;
	}

	.item-card input,
	.item-card textarea {
		min-height: 44px;
		padding: 8px 11px;
		font-size: 0.95rem;
	}

	.item-card textarea {
		min-height: 76px;
		resize: vertical;
	}

	.item-card label {
		font-size: 12px;
	}

	.balance-fields {
		margin-top: 16px;
	}

	.item-amount {
		display: grid;
		align-content: start;
		gap: 6px;
		min-width: 0;
		min-height: 44px;
		padding-top: 24px;
		text-align: right;
	}

	.amount-label {
		color: var(--app-text);
		font-size: 12px;
		font-weight: 600;
	}

	.amount-value {
		color: var(--app-text);
		font-size: 14px;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		line-height: 44px;
		white-space: nowrap;
	}

	.add-button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-height: 42px;
		margin-top: 16px;
		padding: 8px 14px;
		border: 1px solid var(--app-border-strong);
		border-radius: 10px;
		background: var(--app-surface);
		color: var(--app-text);
		font: inherit;
		font-size: 13px;
		font-weight: 700;
		cursor: pointer;
		transition:
			background-color 0.15s ease,
			border-color 0.15s ease;
	}

	.add-button:hover:not(:disabled) {
		border-color: var(--app-text);
		background: var(--app-surface-soft);
	}

	.add-button:disabled {
		opacity: 0.6;
		cursor: not-allowed;
	}

	.totals-preview {
		max-width: 28rem;
		margin: 20px 0 0 auto;
		padding: 16px 18px;
		border: 1px solid var(--app-border);
		border-radius: 12px;
		background: var(--app-surface-soft);
	}

	.totals-preview dl {
		display: grid;
		gap: 9px;
		margin: 0;
	}

	.totals-preview dl > div {
		display: flex;
		justify-content: space-between;
		gap: 16px;
		color: var(--app-muted-strong);
		font-size: 13px;
	}

	.totals-preview dt,
	.totals-preview dd {
		margin: 0;
	}

	.totals-preview dd {
		font-variant-numeric: tabular-nums;
		text-align: right;
	}

	.totals-preview .total-row {
		padding-top: 11px;
		border-top: 1px solid var(--app-border);
		color: var(--app-text);
		font-size: 15px;
		font-weight: 800;
	}

	.preview-note {
		margin: 10px 0 0;
		color: var(--app-muted);
		font-size: 11.5px;
		line-height: 1.45;
	}

	.checkbox-field {
		display: flex;
		align-items: flex-start;
		gap: 11px;
		margin-top: 16px;
		padding: 14px;
		border: 1px solid var(--app-border);
		border-radius: 12px;
		background: var(--app-surface-soft);
		cursor: pointer;
	}

	.checkbox-field input {
		flex: none;
		width: 18px;
		min-height: 18px;
		height: 18px;
		margin: 2px 0 0;
		accent-color: var(--app-text);
		cursor: pointer;
	}

	.checkbox-text {
		display: grid;
		gap: 3px;
		min-width: 0;
	}

	.checkbox-text strong {
		color: var(--app-text);
		font-size: 13px;
		font-weight: 600;
	}

	.checkbox-text .hint {
		margin: 0;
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

	.preview-button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-height: 46px;
		padding: 11px 18px;
		border: 1px solid var(--app-primary-border);
		border-radius: 10px;
		background: var(--app-surface);
		color: var(--app-text);
		font: inherit;
		font-size: 13.5px;
		font-weight: 700;
		cursor: pointer;
		transition:
			background-color 0.15s ease,
			border-color 0.15s ease;
	}

	.preview-button:hover:not(:disabled) {
		border-color: var(--app-primary-hover);
		background: var(--app-surface-soft);
	}

	.preview-button:disabled {
		opacity: 0.6;
		cursor: progress;
	}

	.cancel-link {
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

	.unnumbered-note {
		margin-left: auto;
		color: var(--app-muted);
		font-size: 12px;
		line-height: 1.45;
	}

	.visually-hidden {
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

	@media (max-width: 1180px) {
		.item-grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}

		.item-title,
		.item-description {
			grid-column: 1 / -1;
		}

		.item-amount {
			grid-column: 1 / -1;
			display: flex;
			align-items: baseline;
			justify-content: space-between;
			gap: 12px;
			padding-top: 2px;
			text-align: left;
		}

		.amount-value {
			line-height: 1.4;
		}
	}

	@media (max-width: 700px) {
		.fields {
			grid-template-columns: 1fr;
		}

		.field-wide {
			grid-column: auto;
		}

		.totals-preview {
			max-width: none;
		}

		.unnumbered-note {
			margin-left: 0;
			flex-basis: 100%;
		}
	}

	@media (max-width: 460px) {
		.item-card {
			padding: 12px;
		}

		.item-card input,
		.item-card textarea {
			padding: 8px 10px;
			font-size: 0.9rem;
		}
	}
</style>
