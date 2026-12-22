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
	const brandInitial = $derived.by(() => {
		const source = footerName || invoice.issuer.name;
		const match = source.match(/[\p{L}\p{N}]/u);
		return match ? match[0].toUpperCase() : 'J';
	});
	const hasTerms = $derived(Boolean(invoice.terms.trim() || invoice.paymentInstructions.trim()));
	const balance = $derived(
		invoice.balanceLabel && invoice.balanceCents !== null
			? { label: invoice.balanceLabel, cents: invoice.balanceCents }
			: null
	);
</script>

<article class="sheet" data-template="minimal">
	<header class="top">
		<div class="brand">
			<div class="brand-mark" aria-hidden="true">{brandInitial}</div>
			<div>
				<div class="kicker">{labels.invoice}</div>
				<div class="brand-name">{footerName || invoice.issuer.name || labels.invoice}</div>
			</div>
		</div>
		<div class="doc">
			<div class="doc-label">{labels.number}</div>
			<div class="doc-number">{invoice.number}</div>
			{#if invoice.statusLabel}
				<div class="doc-status">{invoice.statusLabel}</div>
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
		<div class="dates">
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
			<div class="terms">
				{#if invoice.terms.trim()}
					<div class="label">{labels.terms}</div>
					<p class="multiline">{invoice.terms}</p>
				{/if}
				{#if invoice.paymentInstructions.trim()}
					<div class="label">{labels.payment}</div>
					<p class="multiline">{invoice.paymentInstructions}</p>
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
		padding: 54px 60px;
		border-radius: 12px;
		background: #ffffff;
		box-shadow: 0 20px 50px rgb(15 23 42 / 10%);
		color: #111827;
		font-family: var(--font-sans);
		line-height: 1.5;
	}

	.top {
		display: flex;
		justify-content: space-between;
		gap: 28px;
		padding-bottom: 26px;
		border-bottom: 2px solid #111827;
	}

	.brand {
		display: flex;
		align-items: center;
		gap: 14px;
		min-width: 0;
	}

	.brand-mark {
		display: grid;
		flex: none;
		place-items: center;
		width: 38px;
		height: 38px;
		border: 1.5px solid #111827;
		border-radius: 50%;
		color: #111827;
		font-size: 15px;
		font-weight: 800;
	}

	.kicker,
	.doc-label,
	.label {
		color: #6b7280;
		font-size: 10px;
		font-weight: 700;
		letter-spacing: 0.18em;
		text-transform: uppercase;
	}

	.brand-name {
		margin-top: 2px;
		color: #111827;
		font-size: 16px;
		font-weight: 700;
		letter-spacing: -0.01em;
		overflow-wrap: anywhere;
	}

	.doc {
		flex: none;
		text-align: right;
	}

	.doc-number {
		margin-top: 2px;
		color: #111827;
		font-size: 27px;
		font-weight: 500;
		letter-spacing: -0.03em;
		line-height: 1.15;
		overflow-wrap: anywhere;
	}

	.doc-status {
		margin-top: 6px;
		color: #4b5563;
		font-size: 11.5px;
		font-weight: 600;
	}

	.meta {
		display: grid;
		grid-template-columns: 1.1fr 1.15fr 0.85fr;
		gap: 30px;
		margin: 28px 0;
		padding-bottom: 26px;
		border-bottom: 1px solid #e5e7eb;
	}

	.meta > div {
		min-width: 0;
		font-size: 13px;
		line-height: 1.6;
		overflow-wrap: anywhere;
	}

	.label {
		margin-bottom: 6px;
	}

	.meta .name {
		margin-bottom: 2px;
		font-size: 14px;
		font-weight: 700;
	}

	.multiline {
		white-space: pre-line;
	}

	.dates div {
		display: flex;
		flex-direction: column;
		gap: 1px;
		margin-bottom: 10px;
	}

	.dates div:last-child {
		margin-bottom: 0;
	}

	.dates .label {
		margin: 0;
	}

	table {
		width: 100%;
		border-collapse: collapse;
	}

	thead th {
		padding: 0 0 11px;
		border-bottom: 1px solid #111827;
		color: #6b7280;
		font-size: 10px;
		font-weight: 700;
		letter-spacing: 0.15em;
		text-align: left;
		text-transform: uppercase;
	}

	th.num,
	td.num {
		padding-left: 16px;
		text-align: right;
		white-space: nowrap;
	}

	tbody td {
		padding: 17px 0;
		border-bottom: 1px solid #e5e7eb;
		font-size: 13px;
		vertical-align: top;
	}

	.item-title {
		color: #111827;
		font-size: 14px;
		font-weight: 600;
	}

	.item-desc {
		max-width: 52ch;
		margin-top: 3px;
		color: #6b7280;
		font-size: 12.5px;
		line-height: 1.55;
	}

	.lower {
		display: grid;
		grid-template-columns: 1.4fr 1fr;
		align-items: start;
		gap: 40px;
		margin-top: 30px;
	}

	.lower.single {
		grid-template-columns: minmax(0, 320px);
		justify-content: end;
	}

	.terms p {
		margin: 0 0 18px;
		color: #4b5563;
		font-size: 12.5px;
		line-height: 1.65;
		overflow-wrap: anywhere;
	}

	.terms p:last-child {
		margin-bottom: 0;
	}

	.totals {
		padding-top: 13px;
		border-top: 2px solid #111827;
	}

	.totals > div {
		display: flex;
		justify-content: space-between;
		gap: 16px;
		margin-bottom: 8px;
		color: #4b5563;
		font-size: 12.5px;
	}

	.totals > div > span:last-child {
		font-variant-numeric: tabular-nums;
		text-align: right;
	}

	.totals .total {
		margin-top: 4px;
		margin-bottom: 0;
		padding-top: 11px;
		border-top: 1px solid #111827;
		color: #111827;
		font-size: 19px;
		font-weight: 700;
		letter-spacing: -0.02em;
	}

	.totals .balance {
		margin-top: 11px;
		margin-bottom: 0;
		color: #6b7280;
		font-size: 11.5px;
	}

	.notes {
		margin-top: 28px;
		padding-top: 20px;
		border-top: 1px solid #e5e7eb;
	}

	.notes p {
		margin: 0;
		color: #4b5563;
		font-size: 12.5px;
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
		border-top: 1px solid #e5e7eb;
		color: #6b7280;
		font-size: 11px;
		letter-spacing: 0.02em;
	}

	@media (max-width: 720px) {
		.sheet {
			padding: 28px 22px;
		}

		.top {
			flex-direction: column;
			gap: 18px;
		}

		.doc {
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
			padding: 22px 16px;
		}

		table {
			font-size: 11.5px;
		}

		thead th {
			font-size: 9px;
			letter-spacing: 0.09em;
		}

		tbody td {
			padding: 12px 0;
			font-size: 11.5px;
		}

		.item-title {
			font-size: 12.5px;
		}

		.item-desc {
			font-size: 11px;
		}

		th.num,
		td.num {
			padding-left: 6px;
		}

		.totals .total {
			font-size: 17px;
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
