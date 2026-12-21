<script lang="ts">
	import type { InvoiceDocumentData } from '../invoices';
	import ClassicInvoice from './ClassicInvoice.svelte';
	import EditorialInvoice from './EditorialInvoice.svelte';
	import LedgerInvoice from './LedgerInvoice.svelte';
	import MinimalInvoice from './MinimalInvoice.svelte';
	import StudioInvoice from './StudioInvoice.svelte';

	let { invoice }: { invoice: InvoiceDocumentData } = $props();

	const templates = {
		classic: ClassicInvoice,
		minimal: MinimalInvoice,
		editorial: EditorialInvoice,
		studio: StudioInvoice,
		ledger: LedgerInvoice
	} as const;

	const Template = $derived(templates[invoice.template] ?? ClassicInvoice);
</script>

<Template {invoice} />
