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

<article class="sheet" data-template="classic" aria-label={`${labels.invoice} ${invoice.number}`}>
	<header class="top">
		<div class="brand">
			<div class="brand-mark" aria-hidden="true">{brandInitial}</div>
			<div>
				<div class="brand-kicker">{labels.invoice}</div>
				<div class="brand-sub">{footerName || invoice.issuer.name || labels.invoice}</div>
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

	<section class="table-wrap" aria-label={labels.lineItems}>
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
					<tr class="line-item-row">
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

	<section class="summary" class:single={!hasTerms}>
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
		padding: 56px 60px;
		border-radius: 16px;
		background: var(--white);
		box-shadow: 0 24px 60px rgb(20 33 61 / 14%);
		color: var(--ink);
		font-family: var(--font-sans);
		line-height: 1.45;
	}

	.top {
		display: flex;
		justify-content: space-between;
		gap: 28px;
		padding-top: 26px;
		border-top: 6px solid var(--gold);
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
		width: 44px;
		height: 44px;
		border-radius: 10px;
		background: var(--navy);
		color: var(--white);
		font-size: 18px;
		font-weight: 800;
		letter-spacing: 0.02em;
	}

	.brand-kicker {
		color: var(--muted);
		font-size: 11.5px;
		font-weight: 700;
		letter-spacing: 0.18em;
		text-transform: uppercase;
	}

	.brand-sub {
		margin-top: 2px;
		color: var(--muted);
		font-size: 13px;
		overflow-wrap: anywhere;
	}

	.doc {
		flex: none;
		text-align: right;
	}

	.doc-label,
	.label {
		color: var(--muted);
		font-size: 10.5px;
		font-weight: 700;
		letter-spacing: 0.14em;
		text-transform: uppercase;
	}

	.doc-label {
		letter-spacing: 0.16em;
	}

	.doc-number {
		margin-top: 3px;
		color: var(--navy);
		font-family: var(--font-serif);
		font-size: 26px;
		font-weight: 700;
		line-height: 1.15;
		overflow-wrap: anywhere;
	}

	.doc-status {
		display: inline-block;
		margin-top: 8px;
		padding: 5px 10px;
		border-radius: 999px;
		background: var(--gold-soft);
		color: var(--gold-ink);
		font-size: 11.5px;
		font-weight: 700;
	}

	.meta {
		display: grid;
		grid-template-columns: 1.08fr 1.18fr 0.9fr;
		gap: 30px;
		margin: 34px 0 30px;
		padding: 24px 0;
		border-top: 1px solid var(--line);
		border-bottom: 1px solid var(--line);
	}

	.meta > div {
		min-width: 0;
		font-size: 13.5px;
		line-height: 1.55;
		overflow-wrap: anywhere;
	}

	.label {
		margin-bottom: 7px;
	}

	.meta .name {
		margin-bottom: 2px;
		color: var(--navy);
		font-size: 14px;
		font-weight: 700;
		line-height: 1.35;
	}

	.multiline {
		white-space: pre-line;
	}

	.dates div {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 2px;
		margin-bottom: 11px;
		font-size: 13px;
	}

	.dates .label {
		margin: 0;
	}

	.dates div:last-child {
		margin-bottom: 0;
	}

	.table-wrap {
		overflow: hidden;
		border: 1px solid var(--line);
		border-radius: 12px;
	}

	table {
		width: 100%;
		border-collapse: collapse;
	}

	thead th {
		padding: 12px 16px;
		background: var(--soft);
		color: var(--muted);
		font-size: 10.5px;
		font-weight: 700;
		letter-spacing: 0.12em;
		text-align: left;
		text-transform: uppercase;
	}

	th.num,
	td.num {
		text-align: right;
		white-space: nowrap;
	}

	tbody td {
		padding: 18px 16px;
		border-top: 1px solid var(--line);
		font-size: 13.5px;
		vertical-align: top;
	}

	.item-title {
		margin-bottom: 5px;
		color: var(--navy);
		font-size: 14.5px;
		font-weight: 700;
	}

	.item-desc {
		max-width: 52ch;
		color: var(--muted);
		line-height: 1.5;
	}

	.summary {
		display: grid;
		grid-template-columns: 1.35fr 1fr;
		align-items: start;
		gap: 34px;
		margin-top: 28px;
	}

	.summary.single {
		grid-template-columns: minmax(0, 380px);
		justify-content: end;
	}

	.terms p {
		margin: 0 0 16px;
		color: var(--muted);
		font-size: 12.5px;
		line-height: 1.55;
		overflow-wrap: anywhere;
	}

	.terms p:last-child {
		margin-bottom: 0;
	}

	.totals {
		padding: 18px 20px;
		border: 1px solid var(--line);
		border-radius: 12px;
		background: var(--soft);
	}

	.totals > div {
		display: flex;
		justify-content: space-between;
		gap: 16px;
		margin-bottom: 9px;
		font-size: 13px;
	}

	.totals > div > span:last-child {
		font-variant-numeric: tabular-nums;
		text-align: right;
	}

	.totals > div:last-child {
		margin-bottom: 0;
	}

	.totals .total {
		margin-top: 5px;
		padding-top: 12px;
		border-top: 1px solid var(--line);
		color: var(--navy);
		font-size: 16px;
		font-weight: 800;
	}

	.totals .balance {
		margin-top: 10px;
		color: var(--muted);
		font-size: 12px;
	}

	.notes {
		margin-top: 26px;
		padding-top: 20px;
		border-top: 1px solid var(--line);
	}

	.notes p {
		margin: 0;
		color: var(--muted);
		font-size: 12.5px;
		line-height: 1.55;
		overflow-wrap: anywhere;
	}

	.footer {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 8px 16px;
		margin-top: 32px;
		padding-top: 16px;
		border-top: 1px solid var(--line);
		color: var(--muted);
		font-size: 11px;
	}

	@media (max-width: 720px) {
		.sheet {
			padding: 28px 22px;
			border-radius: 12px;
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
			margin: 24px 0;
		}

		.table-wrap {
			overflow-x: auto;
		}

		.summary,
		.summary.single {
			grid-template-columns: 1fr;
			gap: 22px;
		}

		thead th,
		tbody td {
			padding: 11px 10px;
		}

		.item-desc {
			max-width: none;
		}
	}

	@media (max-width: 480px) {
		.sheet {
			padding: 22px 16px;
		}

		.top {
			padding-top: 18px;
		}

		.meta {
			margin: 20px 0;
		}

		thead th {
			padding: 9px 7px;
			font-size: 9.5px;
			letter-spacing: 0.08em;
		}

		tbody td {
			padding: 12px 7px;
			font-size: 11.5px;
		}

		.item-title {
			font-size: 12.5px;
		}

		.item-desc {
			font-size: 11.5px;
		}

		.totals {
			padding: 14px;
		}

		.totals > div {
			font-size: 12px;
		}

		.totals .total {
			font-size: 14.5px;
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

		.top {
			padding-top: 18px;
		}

		.meta {
			margin: 24px 0;
			padding: 18px 0;
		}

		.table-wrap {
			overflow: visible;
		}

		.table-wrap,
		.summary,
		.notes,
		.footer,
		.line-item-row {
			break-inside: avoid;
		}

		thead {
			display: table-header-group;
		}
	}
</style>
