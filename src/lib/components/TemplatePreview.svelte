<script lang="ts">
	let { template }: { template: string } = $props();
</script>

<span class={`preview preview-${template}`} aria-hidden="true">
	{#if template === 'editorial'}
		<span class="mag-word">Invoice</span>
	{/if}

	<span class="head">
		<span class="brand">
			<span class="mark"></span>
			<span class="brand-lines"><i></i><i></i></span>
		</span>
		<span class="doc">
			<i class="doc-label"></i>
			<i class="doc-number"></i>
			<i class="status"></i>
		</span>
	</span>

	<span class="meta"><i></i><i></i><i></i></span>

	<span class="items">
		<i class="thead"></i>
		<span class="row"><i class="desc"></i><i></i><i></i></span>
		<span class="row"><i class="desc"></i><i></i><i></i></span>
	</span>

	<span class="bottom">
		<span class="notes"><i></i><i></i><i></i></span>
		<span class="totals"><i></i><i></i><b></b></span>
	</span>

	<span class="foot"><i></i><i></i></span>
</span>

<style>
	.preview,
	.preview span,
	.preview i,
	.preview b {
		display: block;
	}

	.preview {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 6px;
		color-scheme: only light;
		aspect-ratio: 4 / 5;
		padding: 9px;
		overflow: hidden;
		border: 1px solid #e2e8f0;
		border-radius: 8px;
		background: #ffffff;
	}

	.preview i,
	.preview b {
		font-style: normal;
	}

	.head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 6px;
	}

	.brand {
		display: flex;
		align-items: center;
		gap: 5px;
		min-width: 0;
	}

	.mark {
		flex: none;
		width: 14px;
		height: 14px;
		border-radius: 4px;
	}

	.brand-lines {
		display: grid;
		gap: 3px;
	}

	.brand-lines i {
		height: 3px;
		border-radius: 999px;
	}

	.brand-lines i:first-child {
		width: 27px;
	}

	.brand-lines i:last-child {
		width: 18px;
	}

	.doc {
		display: grid;
		flex: none;
		justify-items: end;
		gap: 3px;
	}

	.doc-label {
		width: 22px;
		height: 2px;
		border-radius: 999px;
	}

	.doc-number {
		width: 48px;
		height: 6px;
		border-radius: 2px;
	}

	.status {
		width: 28px;
		height: 6px;
		border-radius: 999px;
	}

	.meta {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 5px;
	}

	.meta i {
		height: 18px;
		border-radius: 3px;
	}

	.items {
		display: grid;
		gap: 4px;
	}

	.thead {
		height: 5px;
		border-radius: 2px;
	}

	.row {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 17px 24px;
		align-items: center;
		gap: 4px;
	}

	.row i {
		height: 3px;
		border-radius: 999px;
	}

	.bottom {
		display: grid;
		grid-template-columns: 1.2fr 1fr;
		align-items: end;
		gap: 6px;
		margin-top: auto;
	}

	.notes {
		display: grid;
		gap: 3px;
	}

	.notes i {
		height: 2.5px;
		border-radius: 999px;
	}

	.notes i:nth-child(1) {
		width: 88%;
	}

	.notes i:nth-child(2) {
		width: 72%;
	}

	.notes i:nth-child(3) {
		width: 54%;
	}

	.totals {
		display: grid;
		gap: 3px;
		padding: 5px;
		border-radius: 4px;
	}

	.totals i {
		height: 2.5px;
		border-radius: 999px;
	}

	.totals b {
		height: 5px;
		border-radius: 2px;
	}

	.foot {
		display: flex;
		justify-content: space-between;
		padding-top: 4px;
	}

	.foot i {
		width: 30%;
		height: 2px;
		border-radius: 999px;
	}

	.foot i:last-child {
		width: 20%;
	}

	/* Classic */
	.preview-classic {
		padding-top: 12px;
	}

	.preview-classic::before {
		content: '';
		position: absolute;
		inset: 0 0 auto;
		height: 5px;
		background: #c8a24a;
	}

	.preview-classic .mark {
		background: #14213d;
	}

	.preview-classic .brand-lines i:first-child {
		background: #14213d;
	}

	.preview-classic .brand-lines i:last-child {
		background: #94a3b8;
	}

	.preview-classic .doc-label {
		background: #cbd5e1;
	}

	.preview-classic .doc-number {
		background: #14213d;
	}

	.preview-classic .status {
		background: #f7efd8;
		box-shadow: inset 0 0 0 1px #e6c783;
	}

	.preview-classic .meta i {
		border: 1px solid #e5e8f0;
		background: #f7f8fb;
	}

	.preview-classic .thead {
		background: #f1f5f9;
	}

	.preview-classic .row i {
		background: #cbd5e1;
	}

	.preview-classic .row .desc {
		background: #64748b;
	}

	.preview-classic .notes i {
		background: #cbd5e1;
	}

	.preview-classic .totals {
		border: 1px solid #e5e8f0;
		background: #f7f8fb;
	}

	.preview-classic .totals i {
		background: #cbd5e1;
	}

	.preview-classic .totals b {
		background: #14213d;
	}

	.preview-classic .foot {
		border-top: 1px solid #e5e8f0;
	}

	.preview-classic .foot i {
		background: #cbd5e1;
	}

	/* Minimal */
	.preview-minimal {
		padding: 10px;
		border-color: #d1d5db;
	}

	.preview-minimal .head {
		padding-bottom: 5px;
		border-bottom: 1.5px solid #111827;
	}

	.preview-minimal .mark {
		width: 13px;
		height: 13px;
		border: 1.5px solid #111827;
		border-radius: 50%;
		background: transparent;
	}

	.preview-minimal .brand-lines i:first-child {
		background: #111827;
	}

	.preview-minimal .brand-lines i:last-child {
		background: #9ca3af;
	}

	.preview-minimal .doc-label {
		background: #d1d5db;
	}

	.preview-minimal .doc-number {
		background: #111827;
	}

	.preview-minimal .status {
		border-radius: 2px;
		background: #9ca3af;
	}

	.preview-minimal .meta i {
		height: 16px;
		border-radius: 0;
		background-color: transparent;
		background-image: repeating-linear-gradient(to bottom, #d1d5db 0 2px, transparent 2px 6px);
		background-repeat: no-repeat;
		background-size: 72% 100%;
	}

	.preview-minimal .thead {
		height: 3px;
		border-radius: 1px;
		background: #111827;
	}

	.preview-minimal .row {
		padding-bottom: 3px;
		border-bottom: 1px solid #e5e7eb;
	}

	.preview-minimal .row i {
		background: #d1d5db;
	}

	.preview-minimal .row .desc {
		background: #374151;
	}

	.preview-minimal .notes i {
		background: #d1d5db;
	}

	.preview-minimal .totals {
		padding: 5px 0 0;
		border: 0;
		border-top: 1.5px solid #111827;
		border-radius: 0;
		background: transparent;
	}

	.preview-minimal .totals i {
		background: #9ca3af;
	}

	.preview-minimal .totals b {
		background: #111827;
	}

	.preview-minimal .foot {
		border-top: 1px solid #e5e7eb;
	}

	.preview-minimal .foot i {
		background: #d1d5db;
	}

	/* Editorial */
	.preview-editorial {
		padding-top: 11px;
		border-color: #eadfce;
		background: #fffdf9;
	}

	.preview-editorial::before {
		content: '';
		position: absolute;
		inset: 0 0 auto;
		height: 5px;
		background: #9a3412;
	}

	.preview-editorial .mag-word {
		margin: -2px 0 0;
		color: #1c1917;
		font-family: var(--font-serif);
		font-size: 19px;
		font-weight: 700;
		letter-spacing: -0.05em;
		line-height: 0.95;
	}

	.preview-editorial .head {
		align-items: end;
		padding-bottom: 4px;
		border-bottom: 1px solid #1c1917;
	}

	.preview-editorial .mark {
		display: none;
	}

	.preview-editorial .brand-lines i:first-child {
		width: 34px;
		height: 4px;
		border-radius: 1px;
		background: #1c1917;
	}

	.preview-editorial .brand-lines i:last-child {
		width: 22px;
		height: 2px;
		border-radius: 1px;
		background: #9a3412;
	}

	.preview-editorial .doc-label {
		background: #b8a99a;
	}

	.preview-editorial .doc-number {
		border-radius: 1px;
		background: #1c1917;
	}

	.preview-editorial .status {
		border-radius: 999px;
		background: transparent;
		box-shadow: inset 0 0 0 1px #c2410c;
	}

	.preview-editorial .meta i {
		height: 17px;
		border-top: 1px solid #e7ded2;
		border-radius: 0;
		background: #f7f0e5;
	}

	.preview-editorial .thead {
		height: 3px;
		margin-bottom: 1px;
		border-radius: 0;
		background: #1c1917;
	}

	.preview-editorial .row {
		padding-bottom: 3px;
		border-bottom: 1px solid #e7ded2;
	}

	.preview-editorial .row i {
		border-radius: 1px;
		background: #d6cbbd;
	}

	.preview-editorial .row .desc {
		height: 4px;
		background: #57534e;
	}

	.preview-editorial .notes i {
		background: #d6cbbd;
	}

	.preview-editorial .totals {
		padding: 6px 5px 5px;
		border-top: 2.5px solid #9a3412;
		border-radius: 2px;
		background: #f6ede1;
	}

	.preview-editorial .totals i {
		background: #cbb9a4;
	}

	.preview-editorial .totals b {
		height: 6px;
		background: #1c1917;
	}

	.preview-editorial .foot {
		padding-top: 4px;
		border-top: 2px double #1c1917;
	}

	.preview-editorial .foot i {
		background: #b8a99a;
	}

	/* Studio */
	.preview-studio {
		gap: 5px;
		padding: 0;
		border-color: #cfe4e0;
		border-radius: 9px;
	}

	.preview-studio .head {
		padding: 9px 8px 8px;
		background: linear-gradient(135deg, #0b2f2c 0%, #115e59 100%);
	}

	.preview-studio .mark {
		background: #99f6e4;
	}

	.preview-studio .brand-lines i:first-child {
		background: #ffffff;
	}

	.preview-studio .brand-lines i:last-child {
		background: rgb(255 255 255 / 55%);
	}

	.preview-studio .doc-label {
		background: rgb(204 251 241 / 70%);
	}

	.preview-studio .doc-number {
		background: #ffffff;
	}

	.preview-studio .status {
		background: #99f6e4;
	}

	.preview-studio .meta {
		margin: 0 8px;
		gap: 4px;
	}

	.preview-studio .meta i {
		height: 21px;
		border: 1px solid #d7ebe8;
		border-radius: 5px;
		background: #f0fdfa;
	}

	.preview-studio .items {
		gap: 4px;
		margin: 0 8px;
		padding: 5px;
		border: 1px solid #d7ebe8;
		border-radius: 5px;
	}

	.preview-studio .thead {
		height: 4px;
		background: #f0fdfa;
	}

	.preview-studio .row i {
		background: #cbd5e1;
	}

	.preview-studio .row .desc {
		background: #334155;
	}

	.preview-studio .bottom {
		gap: 5px;
		margin: 0 8px;
	}

	.preview-studio .notes i {
		background: #cbd5e1;
	}

	.preview-studio .totals {
		padding: 6px;
		border-radius: 6px;
		background: linear-gradient(150deg, #0f3d3a 0%, #115e59 100%);
	}

	.preview-studio .totals i {
		background: rgb(255 255 255 / 45%);
	}

	.preview-studio .totals b {
		height: 6px;
		background: #99f6e4;
	}

	.preview-studio .foot {
		margin: 1px 8px 8px;
		padding-top: 4px;
		border-top: 1px solid #d7ebe8;
	}

	.preview-studio .foot i {
		background: #cbd5e1;
	}

	/* Ledger */
	.preview-ledger {
		gap: 5px;
		padding: 8px;
		border-color: #b9cbbf;
		border-radius: 5px;
	}

	.preview-ledger .head {
		align-items: start;
		padding-bottom: 5px;
		border-bottom: 1.5px solid #1f513f;
	}

	.preview-ledger .mark {
		width: 13px;
		height: 13px;
		border-radius: 2px;
		background: #1f513f;
	}

	.preview-ledger .brand-lines i:first-child {
		background: #173b2d;
	}

	.preview-ledger .brand-lines i:last-child {
		background: #6b8677;
	}

	.preview-ledger .doc {
		gap: 2px;
		justify-items: stretch;
		padding: 3px 4px;
		border: 1px solid #1f513f;
		background: #f5f9f6;
	}

	.preview-ledger .doc-label {
		width: 18px;
		height: 2px;
		background: #94a3b8;
	}

	.preview-ledger .doc-number {
		width: 40px;
		height: 4px;
		margin-left: auto;
		border-radius: 1px;
		background: #173b2d;
	}

	.preview-ledger .status {
		width: 26px;
		height: 3px;
		margin-left: auto;
		border-radius: 1px;
		background: #2f6f4f;
	}

	.preview-ledger .meta {
		gap: 0;
		border: 1px solid #b9cbbf;
	}

	.preview-ledger .meta i {
		height: 19px;
		border-right: 1px solid #c9d8ce;
		border-radius: 0;
		background: #f8fbf9;
	}

	.preview-ledger .meta i:last-child {
		border-right: 0;
	}

	.preview-ledger .items {
		gap: 0;
		overflow: hidden;
		border: 1px solid #9fb5a7;
	}

	.preview-ledger .thead {
		height: 6px;
		border-radius: 0;
		background: #1f513f;
	}

	.preview-ledger .row {
		gap: 0;
	}

	.preview-ledger .row i {
		height: 3px;
		margin: 5px 3px;
		border-radius: 0;
		background: #c9d8ce;
	}

	.preview-ledger .row .desc {
		background: #173b2d;
	}

	.preview-ledger .row + .row {
		border-top: 1px solid #dbe7e0;
		background: #f8fbf9;
	}

	.preview-ledger .notes i {
		background: #b9cbbf;
	}

	.preview-ledger .totals {
		padding: 5px;
		border: 1px solid #1f513f;
		border-radius: 0;
		background: #ffffff;
	}

	.preview-ledger .totals i {
		background: #c9d8ce;
	}

	.preview-ledger .totals b {
		height: 6px;
		border-radius: 0;
		background: #1f513f;
	}

	.preview-ledger .foot {
		padding-top: 4px;
		border-top: 1.5px solid #1f513f;
	}

	.preview-ledger .foot i {
		background: #9fb5a7;
	}
</style>
