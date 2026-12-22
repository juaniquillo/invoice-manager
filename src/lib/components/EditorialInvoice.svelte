<script lang="ts">
	import {
		formatLongIsoDate,
		formatMoney,
		formatQuantityMilli,
		formatTaxRateBps,
		getInvoiceLabels,
		type InvoiceDocumentData
	} from '../invoices';

	let { invoice }: { invoice: InvoiceDocumentData } = $props();

	const labels = $derived(getInvoiceLabels(invoice.language));
	const footerName = $derived(invoice.issuer.footerName.trim() || invoice.issuer.name.trim());
	const hasTerms = $derived(Boolean(invoice.terms.trim() || invoice.paymentInstructions.trim()));
	const balance = $derived(
		invoice.balanceLabel && invoice.balanceCents !== null
			? { label: invoice.balanceLabel, cents: invoice.balanceCents }
			: null
	);
</script>

<article class="sheet" data-template="editorial">
	<header class="hero">
		<div class="hero-main">
			<div class="eyebrow">{labels.billingDocument}</div>
			<div class="hero-title">{labels.invoice}</div>
			<div class="issuer-line">{invoice.issuer.name}</div>
		</div>
		<div class="doc">
			<div class="doc-label">{labels.invoiceNumber}</div>
			<div class="doc-number">{invoice.number}</div>
			{#if invoice.statusLabel}
				<div class="status">{invoice.statusLabel}</div>
			{/if}
		</div>
	</header>

	<section class="meta" aria-label={labels.invoiceDetails}>
		<div>
			<div class="label">{labels.from}</div>
			<div class="name">{invoice.issuer.name}</div>
			{#if invoice.issuer.address}
				<div class="multiline">{invoice.issuer.address}</div>
			{/if}
			{#if invoice.issuer.contact}
				<div>{invoice.issuer.contact}</div>
			{/if}
			{#if invoice.issuer.taxId}
				<div>{invoice.issuer.taxId}</div>
			{/if}
		</div>
		<div>
			<div class="label">{labels.billTo}</div>
			<div class="name">{invoice.client.name}</div>
			{#if invoice.client.company}
				<div>{invoice.client.company}</div>
			{/if}
			{#if invoice.client.address}
				<div class="multiline">{invoice.client.address}</div>
			{/if}
			{#if invoice.client.email}
				<div>{invoice.client.email}</div>
			{/if}
		</div>
		<div class="details">
			<div>
				<span class="label">{labels.date}</span>
				<span>{formatLongIsoDate(invoice.issueDate, invoice.language)}</span>
			</div>
			<div><span class="label">{labels.due}</span><span>{invoice.dueDateLabel}</span></div>
			<div><span class="label">{labels.currency}</span><span>{invoice.currency}</span></div>
		</div>
	</section>

	<section class="items-wrap" aria-label={labels.lineItems}>
		<table>
			<thead>
				<tr>
					<th scope="col">{labels.description}</th>
					<th scope="col" class="num">{labels.qty}</th>
					<th scope="col" class="num">{labels.price}</th>
					<th scope="col" class="num">{labels.amount}</th>
				</tr>
			</thead>
			<tbody>
				{#each invoice.items as item, index (index)}
					<tr class="item-row">
						<td>
							<div class="item-title">{item.title}</div>
							{#if item.description}
								<div class="item-desc multiline">{item.description}</div>
							{/if}
						</td>
						<td class="num">{formatQuantityMilli(item.quantityMilli)}</td>
						<td class="num">{formatMoney(item.unitPriceCents, invoice.currency)}</td>
						<td class="num">{formatMoney(item.amountCents, invoice.currency)}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</section>

	<section class="lower" class:single={!hasTerms}>
		{#if hasTerms}
			<div class="copy">
				{#if invoice.terms.trim()}
					<div class="block">
						<div class="label">{labels.terms}</div>
						<p class="multiline">{invoice.terms}</p>
					</div>
				{/if}
				{#if invoice.paymentInstructions.trim()}
					<div class="block">
						<div class="label">{labels.payment}</div>
						<p class="multiline">{invoice.paymentInstructions}</p>
					</div>
				{/if}
			</div>
		{/if}

		<div class="totals" aria-label={labels.totals}>
			<div>
				<span>{labels.subtotal}</span>
				<span>{formatMoney(invoice.subtotalCents, invoice.currency)}</span>
			</div>
			{#if invoice.taxRateBps > 0}
				<div>
					<span>{labels.tax} · {formatTaxRateBps(invoice.taxRateBps)}%</span>
					<span>{formatMoney(invoice.taxCents, invoice.currency)}</span>
				</div>
			{:else}
				<div>
					<span>{labels.tax}</span>
					<span>{labels.notIncluded}</span>
				</div>
			{/if}
			<div class="total">
				<span>{labels.totalDue}</span>
				<span>{formatMoney(invoice.totalCents, invoice.currency)}</span>
			</div>
			{#if balance}
				<div class="balance">
					<span>{balance.label}</span>
					<span>{formatMoney(balance.cents, invoice.currency)}</span>
				</div>
			{/if}
		</div>
	</section>

	{#if invoice.notes.trim()}
		<section class="notes">
			<div class="label">{labels.notes}</div>
			<p class="multiline">{invoice.notes}</p>
		</section>
	{/if}

	<footer class="footer">
		<span>{footerName}</span>
		<span>{labels.invoice} {invoice.number}</span>
	</footer>
</article>

<style>
	.sheet {
		width: 100%;
		max-width: 860px;
		margin: 0 auto;
		padding: 48px 60px 44px;
		border-top: 8px solid #9a3412;
		border-radius: 4px;
		background: #fffdf9;
		box-shadow: 0 24px 58px rgb(40 24 12 / 13%);
		color: #1c1917;
		font-family: var(--font-serif);
		line-height: 1.45;
	}

	.hero {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 32px;
		padding-bottom: 28px;
		border-bottom: 1px solid #1c1917;
	}

	.hero-main {
		min-width: 0;
	}

	.eyebrow,
	.label {
		color: #9a3412;
		font-family: var(--font-sans);
		font-size: 10px;
		font-weight: 700;
		letter-spacing: 0.18em;
		text-transform: uppercase;
	}

	.hero-title {
		margin-top: 4px;
		color: #1c1917;
		font-size: 64px;
		font-weight: 700;
		letter-spacing: -0.055em;
		line-height: 0.94;
	}

	.issuer-line {
		margin-top: 12px;
		color: #57534e;
		font-size: 16px;
		font-style: italic;
		overflow-wrap: anywhere;
	}

	.doc {
		flex: none;
		max-width: 300px;
		padding-top: 10px;
		border-top: 1px solid #1c1917;
		text-align: right;
	}

	.doc-label {
		color: #78716c;
		font-family: var(--font-sans);
		font-size: 9.5px;
		font-weight: 700;
		letter-spacing: 0.15em;
		text-transform: uppercase;
	}

	.doc-number {
		margin-top: 5px;
		color: #1c1917;
		font-size: 28px;
		font-weight: 700;
		letter-spacing: -0.02em;
		line-height: 1.15;
		overflow-wrap: anywhere;
	}

	.status {
		display: inline-block;
		margin-top: 10px;
		padding: 4px 10px;
		border: 1px solid #c2410c;
		border-radius: 999px;
		color: #9a3412;
		font-family: var(--font-sans);
		font-size: 10.5px;
		font-weight: 700;
		letter-spacing: 0.04em;
	}

	.meta {
		display: grid;
		grid-template-columns: 1.1fr 1.15fr 0.85fr;
		gap: 30px;
		padding: 22px 0;
		border-bottom: 1px solid #d6cbbd;
	}

	.meta > div {
		min-width: 0;
		color: #44403c;
		font-family: var(--font-sans);
		font-size: 13px;
		line-height: 1.6;
		overflow-wrap: anywhere;
	}

	.label {
		margin-bottom: 6px;
	}

	.meta .name {
		margin-bottom: 2px;
		color: #1c1917;
		font-family: var(--font-serif);
		font-size: 16px;
		font-weight: 700;
		line-height: 1.3;
	}

	.multiline {
		white-space: pre-line;
	}

	.details div {
		display: flex;
		flex-direction: column;
		gap: 1px;
		margin-bottom: 10px;
	}

	.details div:last-child {
		margin-bottom: 0;
	}

	.details .label {
		margin: 0;
	}

	table {
		width: 100%;
		border-collapse: collapse;
	}

	thead th {
		padding: 14px 0 10px;
		border-bottom: 1px solid #1c1917;
		color: #78716c;
		font-family: var(--font-sans);
		font-size: 9.5px;
		font-weight: 700;
		letter-spacing: 0.15em;
		text-align: left;
		text-transform: uppercase;
	}

	th.num,
	td.num {
		padding-left: 16px;
		font-family: var(--font-sans);
		font-variant-numeric: tabular-nums;
		text-align: right;
		white-space: nowrap;
	}

	tbody td {
		padding: 18px 0;
		border-bottom: 1px solid #e7ded2;
		color: #44403c;
		font-family: var(--font-sans);
		font-size: 13px;
		vertical-align: top;
	}

	.item-title {
		color: #1c1917;
		font-family: var(--font-serif);
		font-size: 17px;
		font-weight: 700;
		line-height: 1.3;
	}

	.item-desc {
		max-width: 52ch;
		margin-top: 5px;
		color: #57534e;
		font-family: var(--font-serif);
		font-size: 13px;
		line-height: 1.55;
	}

	.lower {
		display: grid;
		grid-template-columns: 1.3fr 1fr;
		align-items: start;
		gap: 42px;
		margin-top: 28px;
	}

	.lower.single {
		grid-template-columns: minmax(0, 340px);
		justify-content: end;
	}

	.block + .block {
		margin-top: 18px;
	}

	.copy p {
		margin: 0;
		color: #44403c;
		font-size: 13px;
		line-height: 1.65;
		overflow-wrap: anywhere;
	}

	.totals {
		padding: 18px 20px;
		border-top: 3px solid #9a3412;
		border-radius: 2px;
		background: #f6ede1;
	}

	.totals > div {
		display: flex;
		justify-content: space-between;
		gap: 16px;
		margin-bottom: 8px;
		color: #44403c;
		font-family: var(--font-sans);
		font-size: 12.5px;
	}

	.totals > div > span:last-child {
		font-variant-numeric: tabular-nums;
		text-align: right;
	}

	.totals .total {
		gap: 10px;
		margin-top: 5px;
		margin-bottom: 0;
		padding-top: 12px;
		border-top: 1px solid #cdbba5;
		color: #1c1917;
		font-family: var(--font-serif);
		font-size: 20px;
		font-weight: 700;
		white-space: nowrap;
	}

	.totals .balance {
		margin-top: 11px;
		margin-bottom: 0;
		color: #78716c;
		font-family: var(--font-serif);
		font-size: 12px;
		font-style: italic;
	}

	.notes {
		margin-top: 26px;
		padding-top: 18px;
		border-top: 1px dashed #c8b9a6;
	}

	.notes p {
		margin: 0;
		color: #44403c;
		font-size: 13px;
		line-height: 1.65;
		overflow-wrap: anywhere;
	}

	.footer {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 8px 16px;
		margin-top: 34px;
		padding-top: 14px;
		border-top: 3px double #1c1917;
		color: #78716c;
		font-size: 11.5px;
		font-style: italic;
	}

	@media (max-width: 720px) {
		.sheet {
			padding: 30px 22px 28px;
		}

		.hero {
			flex-direction: column;
			align-items: flex-start;
			gap: 20px;
		}

		.hero-title {
			font-size: 52px;
		}

		.doc {
			max-width: none;
			text-align: left;
		}

		.meta {
			grid-template-columns: 1fr;
			gap: 18px;
		}

		.lower,
		.lower.single {
			grid-template-columns: 1fr;
			gap: 24px;
		}

		.items-wrap {
			overflow-x: auto;
		}

		th.num,
		td.num {
			padding-left: 10px;
		}

		.item-desc {
			max-width: none;
		}
	}

	@media (max-width: 480px) {
		.sheet {
			padding: 24px 16px 22px;
		}

		.hero-title {
			font-size: 46px;
		}

		th.num,
		td.num {
			padding-left: 6px;
		}

		thead th {
			font-size: 8.5px;
			letter-spacing: 0.08em;
		}

		tbody td {
			padding: 12px 0;
			font-size: 11.5px;
		}

		.item-title {
			font-size: 14.5px;
		}

		.item-desc {
			font-size: 11.5px;
		}

		.totals .total {
			font-size: 18px;
		}
	}

	@media print {
		@page {
			size: Letter;
			margin: 0.5in;
		}

		:global(*) {
			-webkit-print-color-adjust: exact;
			print-color-adjust: exact;
		}

		.sheet {
			width: auto;
			max-width: none;
			margin: 0;
			padding: 0;
			border-radius: 0;
			background: #fff;
			box-shadow: none;
		}

		.items-wrap {
			overflow: visible;
		}

		.items-wrap,
		.lower,
		.notes,
		.footer,
		.item-row {
			break-inside: avoid;
		}

		thead {
			display: table-header-group;
		}
	}
</style>
