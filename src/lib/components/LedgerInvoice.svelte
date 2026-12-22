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
	const hasNotes = $derived(
		Boolean(invoice.terms.trim() || invoice.paymentInstructions.trim() || invoice.notes.trim())
	);
	const balance = $derived(
		invoice.balanceLabel && invoice.balanceCents !== null
			? { label: invoice.balanceLabel, cents: invoice.balanceCents }
			: null
	);
</script>

<article class="sheet" data-template="ledger">
	<header class="top">
		<div class="brand">
			<div class="brand-mark" aria-hidden="true">{brandInitial}</div>
			<div>
				<div class="kicker">{labels.invoice}</div>
				<div class="brand-name">{footerName || invoice.issuer.name || labels.invoice}</div>
			</div>
		</div>
		<div class="doc">
			<div class="doc-row">
				<span class="doc-label">{labels.invoiceNo}</span>
				<strong class="doc-number">{invoice.number}</strong>
			</div>
			{#if invoice.statusLabel}
				<div class="doc-row">
					<span class="doc-label">{labels.status}</span>
					<strong class="doc-status">{invoice.statusLabel}</strong>
				</div>
			{/if}
		</div>
	</header>

	<section class="meta" aria-label={labels.invoiceDetails}>
		<div class="meta-cell">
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
		<div class="meta-cell">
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
		<div class="meta-cell dates">
			<div>
				<span class="label">{labels.date}</span><span class="mono">
					{formatLongIsoDate(invoice.issueDate, invoice.language)}
				</span>
			</div>
			<div><span class="label">{labels.due}</span><span>{invoice.dueDateLabel}</span></div>
			<div>
				<span class="label">{labels.currency}</span><span class="mono">{invoice.currency}</span>
			</div>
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
						<td class="num mono">{formatQuantityMilli(item.quantityMilli)}</td>
						<td class="num mono">{formatMoney(item.unitPriceCents, invoice.currency)}</td>
						<td class="num mono">{formatMoney(item.amountCents, invoice.currency)}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</section>

	<section class="lower" class:single={!hasNotes}>
		{#if hasNotes}
			<div class="notes-column">
				{#if invoice.terms.trim()}
					<div class="note-row">
						<div class="label">{labels.terms}</div>
						<p class="multiline">{invoice.terms}</p>
					</div>
				{/if}
				{#if invoice.paymentInstructions.trim()}
					<div class="note-row">
						<div class="label">{labels.payment}</div>
						<p class="multiline">{invoice.paymentInstructions}</p>
					</div>
				{/if}
				{#if invoice.notes.trim()}
					<div class="note-row">
						<div class="label">{labels.notes}</div>
						<p class="multiline">{invoice.notes}</p>
					</div>
				{/if}
			</div>
		{/if}

		<div class="totals" aria-label={labels.totals}>
			<div>
				<span>{labels.subtotal}</span>
				<span class="mono">{formatMoney(invoice.subtotalCents, invoice.currency)}</span>
			</div>
			{#if invoice.taxRateBps > 0}
				<div>
					<span>{labels.tax} · {formatTaxRateBps(invoice.taxRateBps)}%</span>
					<span class="mono">{formatMoney(invoice.taxCents, invoice.currency)}</span>
				</div>
			{:else}
				<div>
					<span>{labels.tax}</span>
					<span>{labels.notIncluded}</span>
				</div>
			{/if}
			<div class="total">
				<span>{labels.totalDue}</span>
				<span class="mono">{formatMoney(invoice.totalCents, invoice.currency)}</span>
			</div>
			{#if balance}
				<div class="balance">
					<span>{balance.label}</span>
					<span class="mono">{formatMoney(balance.cents, invoice.currency)}</span>
				</div>
			{/if}
		</div>
	</section>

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
		padding: 38px 44px 34px;
		border: 1px solid #b9cbbf;
		border-radius: 6px;
		background: #ffffff;
		box-shadow: 0 22px 52px rgb(23 59 45 / 12%);
		color: #1c2b24;
		font-family: var(--font-sans);
		line-height: 1.45;
	}

	.mono {
		font-family: ui-monospace, 'SFMono-Regular', Consolas, 'Liberation Mono', monospace;
		font-variant-numeric: tabular-nums;
	}

	.top {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 24px;
		padding-bottom: 18px;
		border-bottom: 2px solid #1f513f;
	}

	.brand {
		display: flex;
		align-items: center;
		gap: 12px;
		min-width: 0;
	}

	.brand-mark {
		display: grid;
		flex: none;
		place-items: center;
		width: 40px;
		height: 40px;
		border-radius: 4px;
		background: #1f513f;
		color: #ffffff;
		font-size: 17px;
		font-weight: 800;
	}

	.kicker,
	.label {
		color: #2f6f4f;
		font-size: 9.5px;
		font-weight: 800;
		letter-spacing: 0.14em;
		text-transform: uppercase;
	}

	.brand-name {
		margin-top: 1px;
		color: #173b2d;
		font-size: 16px;
		font-weight: 800;
		letter-spacing: -0.01em;
		overflow-wrap: anywhere;
	}

	.doc {
		flex: none;
		min-width: 230px;
		border: 1px solid #1f513f;
		background: #f5f9f6;
	}

	.doc-row {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 16px;
		padding: 6px 10px;
	}

	.doc-row + .doc-row {
		border-top: 1px solid #b9cbbf;
	}

	.doc-label {
		color: #556a5e;
		font-size: 9px;
		font-weight: 700;
		letter-spacing: 0.12em;
		text-transform: uppercase;
	}

	.doc-number {
		color: #173b2d;
		font-family: ui-monospace, 'SFMono-Regular', Consolas, 'Liberation Mono', monospace;
		font-size: 19px;
		font-weight: 800;
		letter-spacing: -0.02em;
		white-space: nowrap;
	}

	.doc-status {
		color: #2f6f4f;
		font-size: 11px;
		font-weight: 700;
		text-align: right;
	}

	.meta {
		display: grid;
		grid-template-columns: 1.1fr 1.15fr 0.85fr;
		margin-top: 16px;
		border: 1px solid #b9cbbf;
		background: #ffffff;
	}

	.meta-cell {
		min-width: 0;
		padding: 11px 13px;
		color: #3f5148;
		font-size: 12px;
		line-height: 1.55;
		overflow-wrap: anywhere;
	}

	.meta-cell + .meta-cell {
		border-left: 1px solid #c9d8ce;
	}

	.label {
		margin-bottom: 5px;
	}

	.meta .name {
		margin-bottom: 2px;
		color: #173b2d;
		font-size: 13px;
		font-weight: 800;
	}

	.multiline {
		white-space: pre-line;
	}

	.dates div {
		display: flex;
		flex-direction: column;
		gap: 1px;
		margin-bottom: 8px;
	}

	.dates div:last-child {
		margin-bottom: 0;
	}

	.dates .label {
		margin: 0;
	}

	.items-wrap {
		margin-top: 16px;
		overflow-x: auto;
		border: 1px solid #9fb5a7;
	}

	table {
		width: 100%;
		border-collapse: collapse;
	}

	thead th {
		padding: 9px 11px;
		background: #1f513f;
		color: #ffffff;
		font-size: 9.5px;
		font-weight: 800;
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
		padding: 11px;
		border: 1px solid #c9d8ce;
		color: #2f3f37;
		font-size: 12.5px;
		vertical-align: top;
	}

	tbody tr:nth-child(even) td {
		background: #f8fbf9;
	}

	.item-title {
		color: #173b2d;
		font-size: 13.5px;
		font-weight: 800;
	}

	.item-desc {
		max-width: 52ch;
		margin-top: 3px;
		color: #556a5e;
		font-size: 11.5px;
		line-height: 1.5;
	}

	.lower {
		display: grid;
		grid-template-columns: 1.35fr 1fr;
		align-items: start;
		gap: 26px;
		margin-top: 18px;
	}

	.lower.single {
		grid-template-columns: minmax(0, 330px);
		justify-content: end;
	}

	.note-row {
		display: grid;
		grid-template-columns: minmax(78px, max-content) minmax(0, 1fr);
		gap: 12px;
		padding: 9px 0;
		border-bottom: 1px dotted #b9cbbf;
	}

	.note-row:first-child {
		padding-top: 0;
	}

	.note-row .label {
		margin: 2px 0 0;
	}

	.note-row p {
		margin: 0;
		color: #3f5148;
		font-size: 12px;
		line-height: 1.6;
		overflow-wrap: anywhere;
	}

	.totals {
		border: 1px solid #1f513f;
		background: #ffffff;
	}

	.totals > div {
		display: flex;
		justify-content: space-between;
		gap: 14px;
		padding: 8px 11px;
		border-bottom: 1px solid #c9d8ce;
		color: #3f5148;
		font-size: 12px;
	}

	.totals > div > span:last-child {
		text-align: right;
	}

	.totals .total {
		padding: 11px;
		border-bottom: 0;
		background: #1f513f;
		color: #ffffff;
		font-size: 13px;
		font-weight: 800;
	}

	.totals .total > span:last-child {
		font-size: 16px;
		font-weight: 800;
	}

	.totals .balance {
		border-top: 1px solid #1f513f;
		border-bottom: 0;
		background: #f5f9f6;
		color: #556a5e;
		font-size: 11px;
	}

	.footer {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 8px 16px;
		margin-top: 24px;
		padding-top: 12px;
		border-top: 2px solid #1f513f;
		color: #556a5e;
		font-family: ui-monospace, 'SFMono-Regular', Consolas, 'Liberation Mono', monospace;
		font-size: 10px;
		letter-spacing: 0.02em;
	}

	@media (max-width: 720px) {
		.sheet {
			padding: 24px 20px 22px;
		}

		.top {
			flex-direction: column;
			gap: 16px;
		}

		.doc {
			width: 100%;
			min-width: 0;
		}

		.meta {
			grid-template-columns: 1fr;
		}

		.meta-cell + .meta-cell {
			border-top: 1px solid #c9d8ce;
			border-left: 0;
		}

		.lower,
		.lower.single {
			grid-template-columns: 1fr;
		}

		.item-desc {
			max-width: none;
		}
	}

	@media (max-width: 480px) {
		.sheet {
			padding: 20px 14px 18px;
		}

		thead th {
			padding: 8px 6px;
			font-size: 8.5px;
			letter-spacing: 0.06em;
		}

		tbody td {
			padding: 9px 6px;
			font-size: 11px;
		}

		.item-title {
			font-size: 12px;
		}

		.item-desc {
			font-size: 10.5px;
		}

		.doc-number {
			font-size: 17px;
		}

		.note-row {
			grid-template-columns: minmax(65px, max-content) minmax(0, 1fr);
			gap: 8px;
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
			border: 0;
			border-radius: 0;
			box-shadow: none;
		}

		.items-wrap {
			overflow: visible;
		}

		.items-wrap,
		.lower,
		.totals,
		.footer,
		.item-row {
			break-inside: avoid;
		}

		thead {
			display: table-header-group;
		}
	}
</style>
