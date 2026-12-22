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
	const hasCopy = $derived(
		Boolean(invoice.terms.trim() || invoice.paymentInstructions.trim() || invoice.notes.trim())
	);
	const balance = $derived(
		invoice.balanceLabel && invoice.balanceCents !== null
			? { label: invoice.balanceLabel, cents: invoice.balanceCents }
			: null
	);
</script>

<article class="sheet" data-template="studio">
	<header class="hero">
		<div class="brand">
			<div class="brand-mark" aria-hidden="true">{brandInitial}</div>
			<div>
				<div class="brand-kicker">{labels.invoice}</div>
				<div class="brand-name">{footerName || invoice.issuer.name || labels.invoice}</div>
			</div>
		</div>
		<div class="doc">
			<div class="doc-label">{labels.invoiceNumber}</div>
			<div class="doc-number">{invoice.number}</div>
			{#if invoice.statusLabel}
				<div class="doc-status">{invoice.statusLabel}</div>
			{/if}
		</div>
	</header>

	<div class="body">
		<section class="meta" aria-label={labels.invoiceDetails}>
			<div class="info-card">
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
			<div class="info-card">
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
			<div class="info-card dates">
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

		<section class="lower" class:single={!hasCopy}>
			{#if hasCopy}
				<div class="copy">
					{#if invoice.terms.trim()}
						<div class="copy-block">
							<div class="label">{labels.terms}</div>
							<p class="multiline">{invoice.terms}</p>
						</div>
					{/if}
					{#if invoice.paymentInstructions.trim()}
						<div class="copy-block">
							<div class="label">{labels.payment}</div>
							<p class="multiline">{invoice.paymentInstructions}</p>
						</div>
					{/if}
					{#if invoice.notes.trim()}
						<div class="copy-block notes-block">
							<div class="label">{labels.notes}</div>
							<p class="multiline">{invoice.notes}</p>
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

		<footer class="footer">
			<span>{footerName}</span>
			<span>{labels.invoice} {invoice.number}</span>
		</footer>
	</div>
</article>

<style>
	.sheet {
		width: 100%;
		max-width: 860px;
		margin: 0 auto;
		overflow: hidden;
		border-radius: 20px;
		background: #ffffff;
		box-shadow: 0 26px 60px rgb(12 45 42 / 18%);
		color: #0f172a;
		font-family: var(--font-sans);
		line-height: 1.5;
	}

	.hero {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 28px;
		padding: 32px 36px 30px;
		background:
			radial-gradient(24rem 18rem at 100% 0%, rgb(94 234 212 / 24%), transparent 62%),
			linear-gradient(135deg, #0b2f2c 0%, #115e59 100%);
		color: #ffffff;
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
		width: 46px;
		height: 46px;
		border-radius: 13px;
		background: #99f6e4;
		color: #0b2f2c;
		font-size: 19px;
		font-weight: 800;
	}

	.brand-kicker,
	.doc-label,
	.label {
		font-size: 10px;
		font-weight: 700;
		letter-spacing: 0.16em;
		text-transform: uppercase;
	}

	.brand-kicker {
		color: #99f6e4;
	}

	.brand-name {
		margin-top: 2px;
		color: #ffffff;
		font-size: 16px;
		font-weight: 700;
		overflow-wrap: anywhere;
	}

	.doc {
		flex: none;
		text-align: right;
	}

	.doc-label {
		color: rgb(204 251 241 / 76%);
	}

	.doc-number {
		margin-top: 4px;
		color: #ffffff;
		font-size: 31px;
		font-weight: 800;
		letter-spacing: -0.03em;
		line-height: 1.1;
		overflow-wrap: anywhere;
	}

	.doc-status {
		display: inline-block;
		margin-top: 9px;
		padding: 5px 11px;
		border-radius: 999px;
		background: #99f6e4;
		color: #0b2f2c;
		font-size: 11px;
		font-weight: 800;
	}

	.body {
		padding: 28px 36px 34px;
	}

	.meta {
		display: grid;
		grid-template-columns: 1.1fr 1.15fr 0.85fr;
		gap: 14px;
	}

	.info-card {
		min-width: 0;
		padding: 15px 17px;
		border: 1px solid #e2ecea;
		border-radius: 14px;
		background: #f7faf9;
		color: #475569;
		font-size: 12.5px;
		line-height: 1.6;
		overflow-wrap: anywhere;
	}

	.label {
		margin-bottom: 6px;
		color: #0f766e;
	}

	.info-card .name {
		margin-bottom: 2px;
		color: #0f172a;
		font-size: 13.5px;
		font-weight: 700;
	}

	.multiline {
		white-space: pre-line;
	}

	.dates div {
		display: flex;
		flex-direction: column;
		gap: 1px;
		margin-bottom: 9px;
	}

	.dates div:last-child {
		margin-bottom: 0;
	}

	.dates .label {
		margin: 0;
	}

	.items-wrap {
		margin-top: 22px;
		overflow: hidden;
		border: 1px solid #dbe7e5;
		border-radius: 14px;
	}

	table {
		width: 100%;
		border-collapse: collapse;
	}

	thead th {
		padding: 11px 14px;
		background: #f0fdfa;
		color: #0f766e;
		font-size: 9.5px;
		font-weight: 800;
		letter-spacing: 0.12em;
		text-align: left;
		text-transform: uppercase;
	}

	th.num,
	td.num {
		font-variant-numeric: tabular-nums;
		text-align: right;
		white-space: nowrap;
	}

	tbody td {
		padding: 16px 14px;
		border-top: 1px solid #e2ecea;
		color: #334155;
		font-size: 13px;
		vertical-align: top;
	}

	.item-title {
		color: #0f172a;
		font-size: 14.5px;
		font-weight: 700;
	}

	.item-desc {
		max-width: 52ch;
		margin-top: 3px;
		color: #64748b;
		font-size: 12.5px;
		line-height: 1.55;
	}

	.lower {
		display: grid;
		grid-template-columns: 1.35fr 1fr;
		align-items: start;
		gap: 22px;
		margin-top: 24px;
	}

	.lower.single {
		grid-template-columns: minmax(0, 330px);
		justify-content: end;
	}

	.copy {
		display: grid;
		gap: 12px;
	}

	.copy-block {
		padding: 13px 16px;
		border: 1px solid #e2ecea;
		border-radius: 12px;
		background: #f8fafc;
	}

	.copy-block p {
		margin: 0;
		color: #475569;
		font-size: 12.5px;
		line-height: 1.6;
		overflow-wrap: anywhere;
	}

	.notes-block {
		border-color: #b7efe5;
		background: #effdfa;
	}

	.totals {
		padding: 18px 20px;
		border-radius: 16px;
		background: linear-gradient(150deg, #0f3d3a 0%, #115e59 100%);
		color: #ffffff;
	}

	.totals > div {
		display: flex;
		justify-content: space-between;
		gap: 16px;
		margin-bottom: 8px;
		color: rgb(255 255 255 / 78%);
		font-size: 12.5px;
	}

	.totals > div > span:last-child {
		color: #ffffff;
		font-variant-numeric: tabular-nums;
		text-align: right;
	}

	.totals .total {
		margin-top: 5px;
		margin-bottom: 0;
		padding-top: 13px;
		border-top: 1px solid rgb(255 255 255 / 20%);
		font-size: 16px;
		font-weight: 700;
	}

	.totals .total > span:last-child {
		color: #99f6e4;
		font-size: 21px;
		font-weight: 800;
		letter-spacing: -0.02em;
	}

	.totals .balance {
		margin-top: 11px;
		margin-bottom: 0;
		color: rgb(255 255 255 / 66%);
		font-size: 11.5px;
	}

	.totals .balance > span:last-child {
		color: rgb(255 255 255 / 78%);
		font-size: 11.5px;
	}

	.footer {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 8px 16px;
		margin-top: 26px;
		padding-top: 14px;
		border-top: 1px solid #dbe7e5;
		color: #64748b;
		font-size: 11px;
	}

	@media (max-width: 720px) {
		.hero {
			flex-direction: column;
			gap: 20px;
			padding: 26px 22px 24px;
		}

		.doc {
			text-align: left;
		}

		.body {
			padding: 22px 20px 26px;
		}

		.meta {
			grid-template-columns: 1fr;
		}

		.items-wrap {
			overflow-x: auto;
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
		.hero {
			padding: 22px 16px 20px;
		}

		.body {
			padding: 18px 16px 22px;
		}

		.doc-number {
			font-size: 26px;
		}

		thead th {
			padding: 9px 7px;
			font-size: 8.5px;
			letter-spacing: 0.07em;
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
			padding: 15px 16px;
		}

		.totals .total > span:last-child {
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
			overflow: visible;
			border-radius: 0;
			box-shadow: none;
		}

		.hero {
			border-radius: 12px;
		}

		.body {
			padding: 24px 0 0;
		}

		.items-wrap {
			overflow: visible;
		}

		.items-wrap,
		.lower,
		.copy-block,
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
