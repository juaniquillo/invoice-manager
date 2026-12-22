export const DEFAULT_DUE_DATE_LABEL = 'Due on receipt';

export const INVOICE_TEMPLATES = [
	{
		id: 'classic',
		name: 'Classic',
		description: 'Navy and gold with a formal serif headline and balanced details.'
	},
	{
		id: 'minimal',
		name: 'Minimal',
		description: 'A clean monochrome layout with generous whitespace and fine rules.'
	},
	{
		id: 'editorial',
		name: 'Editorial',
		description: 'Magazine-style serif typography with a bold headline and warm accents.'
	},
	{
		id: 'studio',
		name: 'Studio',
		description: 'A bold modern color header with rounded cards and soft teal accents.'
	},
	{
		id: 'ledger',
		name: 'Ledger',
		description: 'A compact accounting-style grid with ruled cells and tabular numbers.'
	}
] as const;

export type InvoiceTemplateId = (typeof INVOICE_TEMPLATES)[number]['id'];

export const DEFAULT_INVOICE_TEMPLATE: InvoiceTemplateId = 'classic';

export function isInvoiceTemplateId(value: string): value is InvoiceTemplateId {
	return INVOICE_TEMPLATES.some((template) => template.id === value);
}

export function getInvoiceTemplateMeta(id: string): (typeof INVOICE_TEMPLATES)[number] {
	return INVOICE_TEMPLATES.find((template) => template.id === id) ?? INVOICE_TEMPLATES[0];
}

export const INVOICE_LANGUAGES = [
	{
		id: 'en',
		name: 'English',
		description: 'Invoice labels and dates in English.',
		sample: 'Invoice · Due · Total due'
	},
	{
		id: 'es',
		name: 'Spanish',
		description: 'Invoice labels and dates in Spanish.',
		sample: 'Factura · Vence · Total a pagar'
	}
] as const;

export type InvoiceLanguage = (typeof INVOICE_LANGUAGES)[number]['id'];

export const DEFAULT_INVOICE_LANGUAGE: InvoiceLanguage = 'en';

export function isInvoiceLanguage(value: string): value is InvoiceLanguage {
	return INVOICE_LANGUAGES.some((language) => language.id === value);
}

export function getInvoiceLanguageMeta(id: string): (typeof INVOICE_LANGUAGES)[number] {
	return INVOICE_LANGUAGES.find((language) => language.id === id) ?? INVOICE_LANGUAGES[0];
}

export interface InvoiceLabels {
	invoice: string;
	billingDocument: string;
	number: string;
	invoiceNumber: string;
	invoiceNo: string;
	status: string;
	from: string;
	billTo: string;
	date: string;
	due: string;
	currency: string;
	description: string;
	qty: string;
	price: string;
	amount: string;
	terms: string;
	payment: string;
	notes: string;
	subtotal: string;
	tax: string;
	notIncluded: string;
	totalDue: string;
	invoiceDetails: string;
	lineItems: string;
	totals: string;
	unnumbered: string;
	draftWatermark: string;
	voidWatermark: string;
}

const INVOICE_LABELS: Record<InvoiceLanguage, InvoiceLabels> = {
	en: {
		invoice: 'Invoice',
		billingDocument: 'Billing document',
		number: 'Number',
		invoiceNumber: 'Invoice number',
		invoiceNo: 'Invoice no.',
		status: 'Status',
		from: 'From',
		billTo: 'Bill to',
		date: 'Date',
		due: 'Due',
		currency: 'Currency',
		description: 'Description',
		qty: 'Qty',
		price: 'Price',
		amount: 'Amount',
		terms: 'Terms',
		payment: 'Payment',
		notes: 'Notes',
		subtotal: 'Subtotal',
		tax: 'Tax (IVU)',
		notIncluded: 'Not included',
		totalDue: 'Total due',
		invoiceDetails: 'Invoice details',
		lineItems: 'Line items',
		totals: 'Totals',
		unnumbered: 'Unnumbered',
		draftWatermark: 'DRAFT',
		voidWatermark: 'VOID'
	},
	es: {
		invoice: 'Factura',
		billingDocument: 'Documento de facturación',
		number: 'Número',
		invoiceNumber: 'Número de factura',
		invoiceNo: 'Factura n.º',
		status: 'Estado',
		from: 'De',
		billTo: 'Facturar a',
		date: 'Fecha',
		due: 'Vence',
		currency: 'Moneda',
		description: 'Descripción',
		qty: 'Cant.',
		price: 'Precio',
		amount: 'Importe',
		terms: 'Condiciones',
		payment: 'Pago',
		notes: 'Notas',
		subtotal: 'Subtotal',
		tax: 'IVU',
		notIncluded: 'No incluido',
		totalDue: 'Total a pagar',
		invoiceDetails: 'Detalles de la factura',
		lineItems: 'Líneas de la factura',
		totals: 'Totales',
		unnumbered: 'Sin número',
		draftWatermark: 'BORRADOR',
		voidWatermark: 'ANULADA'
	}
};

/** Returns invoice-document labels for the stored language, falling back to English. */
export function getInvoiceLabels(language: string): InvoiceLabels {
	return INVOICE_LABELS[isInvoiceLanguage(language) ? language : DEFAULT_INVOICE_LANGUAGE];
}

export const INVOICE_LIMITS = {
	statusLabel: 80,
	dueDateLabel: 120,
	terms: 2000,
	paymentInstructions: 1200,
	notes: 1200,
	balanceLabel: 120,
	itemTitle: 200,
	itemDescription: 1000,
	itemCount: 100,
	quantityChars: 16,
	unitPriceChars: 18,
	taxRateChars: 6,
	voidReason: 300
} as const;

/** 1,000,000.000 units, stored as 1,000,000,000 thousandths. */
export const MAX_QUANTITY_MILLI = 1_000_000_000;

/** USD 999,999.99, stored as 99,999,999 cents. */
export const MAX_UNIT_PRICE_CENTS = 99_999_999;

/** USD 9,999,999,999.99; keeps every stored amount a safe integer. */
export const MAX_TOTAL_CENTS = 999_999_999_999;

export interface InvoiceItemFormValues {
	title: string;
	description: string;
	quantity: string;
	unitPrice: string;
}

export interface InvoiceFormValues {
	clientId: string;
	template: string;
	language: string;
	statusLabel: string;
	issueDate: string;
	dueDateLabel: string;
	taxMode: 'none' | 'tax';
	taxRate: string;
	terms: string;
	paymentInstructions: string;
	notes: string;
	balanceEnabled: boolean;
	balanceLabel: string;
	balanceAmount: string;
	items: InvoiceItemFormValues[];
}

export interface InvoiceItemFormErrors {
	title?: string;
	description?: string;
	quantity?: string;
	unitPrice?: string;
}

export interface InvoiceFormErrors {
	clientId?: string;
	template?: string;
	language?: string;
	statusLabel?: string;
	issueDate?: string;
	dueDateLabel?: string;
	taxRate?: string;
	terms?: string;
	paymentInstructions?: string;
	notes?: string;
	balanceLabel?: string;
	balanceAmount?: string;
	items?: string;
	itemErrors?: Record<number, InvoiceItemFormErrors>;
}

export interface InvoiceClientOption {
	id: number;
	name: string;
	company: string;
	archived: boolean;
}

export interface InvoiceDocumentIssuer {
	name: string;
	address: string;
	contact: string;
	taxId: string;
	footerName: string;
}

export interface InvoiceDocumentClient {
	name: string;
	company: string;
	address: string;
	email: string;
}

export interface InvoiceDocumentItem {
	title: string;
	description: string;
	quantityMilli: number;
	unitPriceCents: number;
	amountCents: number;
}

/** Values needed to render an invoice document preview, whether draft or issued. */
export interface InvoiceDocumentData {
	template: InvoiceTemplateId;
	language: InvoiceLanguage;
	number: string;
	statusLabel: string;
	issueDate: string;
	dueDateLabel: string;
	currency: string;
	taxRateBps: number;
	subtotalCents: number;
	taxCents: number;
	totalCents: number;
	balanceLabel: string | null;
	balanceCents: number | null;
	terms: string;
	paymentInstructions: string;
	notes: string;
	issuer: InvoiceDocumentIssuer;
	client: InvoiceDocumentClient;
	items: InvoiceDocumentItem[];
}

const moneyFormatters = new Map<string, Intl.NumberFormat>();

/** Formats integer cents with their currency code, for example "USD 2,000.00". */
export function formatMoney(cents: number, currency = 'USD'): string {
	let formatter = moneyFormatters.get(currency);
	if (!formatter) {
		formatter = new Intl.NumberFormat('en-US', {
			style: 'currency',
			currency,
			currencyDisplay: 'code'
		});
		moneyFormatters.set(currency, formatter);
	}
	// Intl uses a non-breaking space before the currency code; keep a normal space for consistent text.
	return formatter.format(cents / 100).replace(/\u00a0/g, ' ');
}

/** Parses a decimal quantity with up to three decimals into thousandths. */
export function parseQuantityMilli(input: string): number | null {
	const value = input.trim();
	if (!/^\d+(?:\.\d{1,3})?$/.test(value)) return null;

	const [whole, fraction = ''] = value.split('.');
	const wholeNumber = Number(whole);
	const quantityMilli = wholeNumber * 1000 + Number(fraction.padEnd(3, '0'));

	if (!Number.isSafeInteger(quantityMilli) || quantityMilli > MAX_QUANTITY_MILLI) return null;
	return quantityMilli;
}

/** Formats thousandths without unnecessary trailing zeros, for example 1500 -> "1.5". */
export function formatQuantityMilli(quantityMilli: number): string {
	const whole = Math.floor(quantityMilli / 1000);
	const fraction = String(quantityMilli % 1000)
		.padStart(3, '0')
		.replace(/0+$/, '');
	return fraction ? `${whole}.${fraction}` : String(whole);
}

/** Parses a USD amount (plain or with a leading $ and thousands commas) into cents. */
export function parsePriceCents(input: string): number | null {
	let value = input.trim();
	if (value.startsWith('$')) {
		value = value.slice(1).trim();
	}

	if (value.includes(',')) {
		if (!/^\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?$/.test(value)) return null;
		value = value.replaceAll(',', '');
	}

	if (!/^\d+(?:\.\d{1,2})?$/.test(value)) return null;

	const [whole, fraction = ''] = value.split('.');
	const wholeNumber = Number(whole);
	const cents = wholeNumber * 100 + Number(fraction.padEnd(2, '0'));

	if (!Number.isSafeInteger(cents) || cents > MAX_UNIT_PRICE_CENTS) return null;
	return cents;
}

/** Formats cents as a plain editable amount, for example 200000 -> "2000.00". */
export function formatCentsInput(cents: number): string {
	const whole = Math.floor(cents / 100);
	const fraction = String(cents % 100).padStart(2, '0');
	return `${whole}.${fraction}`;
}

/** Parses a tax percentage with up to two decimals into basis points (11.5 -> 1150). */
export function parseTaxRateBps(input: string): number | null {
	let value = input.trim();
	if (value.endsWith('%')) {
		value = value.slice(0, -1).trim();
	}
	if (!/^\d{1,3}(?:\.\d{1,2})?$/.test(value)) return null;

	const [whole, fraction = ''] = value.split('.');
	const basisPoints = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
	if (!Number.isSafeInteger(basisPoints) || basisPoints > 10_000) return null;
	return basisPoints;
}

/** Formats basis points as a percentage without trailing zeros, for example 1150 -> "11.5". */
export function formatTaxRateBps(taxRateBps: number): string {
	const whole = Math.floor(taxRateBps / 100);
	const fraction = String(taxRateBps % 100)
		.padStart(2, '0')
		.replace(/0+$/, '');
	return fraction ? `${whole}.${fraction}` : String(whole);
}

/**
 * Multiplies quantity (thousandths) by unit price (cents) and rounds half-up
 * to cents using integer arithmetic. Returns null when the amount is too large.
 */
export function calculateLineAmountCents(
	quantityMilli: number,
	unitPriceCents: number
): number | null {
	if (
		!Number.isSafeInteger(quantityMilli) ||
		!Number.isSafeInteger(unitPriceCents) ||
		quantityMilli < 0 ||
		unitPriceCents < 0
	) {
		return null;
	}

	const amount = (BigInt(quantityMilli) * BigInt(unitPriceCents) + 500n) / 1000n;
	if (amount > BigInt(MAX_TOTAL_CENTS)) return null;
	return Number(amount);
}

/** Applies a tax rate in basis points to a subtotal in cents, rounding half-up. */
export function calculateTaxCents(subtotalCents: number, taxRateBps: number): number {
	if (
		!Number.isSafeInteger(subtotalCents) ||
		!Number.isSafeInteger(taxRateBps) ||
		subtotalCents < 0 ||
		taxRateBps < 0
	) {
		return Number.NaN;
	}

	const tax = (BigInt(subtotalCents) * BigInt(taxRateBps) + 5000n) / 10000n;
	if (tax > BigInt(Number.MAX_SAFE_INTEGER)) return Number.NaN;
	return Number(tax);
}

export function isValidIsoDate(value: string): boolean {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

	const [year, month, day] = value.split('-').map(Number);
	const date = new Date(Date.UTC(year, month - 1, day));
	return (
		date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
	);
}

const dateFormatter = new Intl.DateTimeFormat('en-US', {
	month: 'short',
	day: 'numeric',
	year: 'numeric',
	timeZone: 'UTC'
});

/** Formats a YYYY-MM-DD date for display, for example "Dec 9, 2026". */
export function formatIsoDate(value: string): string {
	if (!isValidIsoDate(value)) return value;
	const [year, month, day] = value.split('-').map(Number);
	return dateFormatter.format(new Date(Date.UTC(year, month - 1, day)));
}

const longDateFormatters = new Map<InvoiceLanguage, Intl.DateTimeFormat>();

function getLongDateFormatter(language: InvoiceLanguage): Intl.DateTimeFormat {
	let formatter = longDateFormatters.get(language);
	if (!formatter) {
		formatter = new Intl.DateTimeFormat(language === 'es' ? 'es-PR' : 'en-US', {
			month: 'long',
			day: 'numeric',
			year: 'numeric',
			timeZone: 'UTC'
		});
		longDateFormatters.set(language, formatter);
	}
	return formatter;
}

/** Formats a YYYY-MM-DD date for documents, for example "December 9, 2026" or "9 de diciembre de 2026". */
export function formatLongIsoDate(
	value: string,
	language: InvoiceLanguage = DEFAULT_INVOICE_LANGUAGE
): string {
	if (!isValidIsoDate(value)) return value;
	const [year, month, day] = value.split('-').map(Number);
	return getLongDateFormatter(language).format(new Date(Date.UTC(year, month - 1, day)));
}

/** Returns the four-digit year from a document issue date (YYYY-MM-DD). */
export function getInvoiceIssueYear(issueDate: string): string {
	return issueDate.slice(0, 4);
}

/** Formats a sequence as PREFIX-YYYY-NNN, for example JQ-2026-001. */
export function formatInvoiceNumber(prefix: string, year: string, sequence: number): string {
	return `${prefix}-${year}-${String(sequence).padStart(3, '0')}`;
}

/**
 * Finds the next available number for one prefix and year. Existing numbers in other
 * years, other prefixes, or legacy formats (such as HDLC-2026-001) are left out.
 */
export function nextInvoiceNumber(
	existingNumbers: Iterable<string | null>,
	prefix: string,
	year: string
): string {
	const stem = `${prefix}-${year}-`;
	let highest = 0;

	for (const number of existingNumbers) {
		if (!number || !number.startsWith(stem)) continue;
		const suffix = number.slice(stem.length);
		if (!/^\d+$/.test(suffix)) continue;
		const sequence = Number(suffix);
		if (!Number.isSafeInteger(sequence)) continue;
		highest = Math.max(highest, sequence);
	}

	return formatInvoiceNumber(prefix, year, highest + 1);
}

/** Returns today's local calendar date as YYYY-MM-DD. */
export function getTodayIsoDate(date = new Date()): string {
	const year = date.getFullYear();
	const month = String(date.getMonth() + 1).padStart(2, '0');
	const day = String(date.getDate()).padStart(2, '0');
	return `${year}-${month}-${day}`;
}
