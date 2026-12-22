import { asc, eq, isNull, or, sql } from 'drizzle-orm';
import {
	DEFAULT_DUE_DATE_LABEL,
	DEFAULT_INVOICE_LANGUAGE,
	DEFAULT_INVOICE_TEMPLATE,
	INVOICE_LIMITS,
	MAX_TOTAL_CENTS,
	calculateLineAmountCents,
	calculateTaxCents,
	formatCentsInput,
	formatMoney,
	formatQuantityMilli,
	formatTaxRateBps,
	getTodayIsoDate,
	isInvoiceLanguage,
	isInvoiceTemplateId,
	isValidIsoDate,
	parsePriceCents,
	parseQuantityMilli,
	parseTaxRateBps,
	type InvoiceClientOption,
	type InvoiceFormErrors,
	type InvoiceFormValues,
	type InvoiceItemFormErrors,
	type InvoiceItemFormValues,
	type InvoiceLanguage,
	type InvoiceTemplateId
} from '../invoices';
import { db } from './db/index';
import { clients, type Invoice, type InvoiceItem } from './db/schema';

export interface PreparedInvoiceItem {
	position: number;
	title: string;
	description: string;
	quantityMilli: number;
	unitPriceCents: number;
	amountCents: number;
}

export interface ValidatedInvoiceData {
	clientId: number;
	template: InvoiceTemplateId;
	language: InvoiceLanguage;
	statusLabel: string;
	issueDate: string;
	dueDateLabel: string;
	taxRateBps: number;
	subtotalCents: number;
	taxCents: number;
	totalCents: number;
	balanceLabel: string | null;
	balanceCents: number | null;
	terms: string;
	paymentInstructions: string;
	notes: string;
	items: PreparedInvoiceItem[];
}

export interface InvoiceValidationResult {
	errors: InvoiceFormErrors;
	data: ValidatedInvoiceData | null;
}

function readString(formData: FormData, key: string): string {
	const value = formData.get(key);
	return typeof value === 'string' ? value : '';
}

function readStrings(formData: FormData, key: string): string[] {
	return formData.getAll(key).map((value) => (typeof value === 'string' ? value : ''));
}

function singleLine(value: string): string {
	return value.replace(/\s+/g, ' ').trim();
}

function multiline(value: string): string {
	return value.replace(/\r\n?/g, '\n').trim();
}

export function readInvoiceForm(formData: FormData): InvoiceFormValues {
	const titles = readStrings(formData, 'itemTitle');
	const descriptions = readStrings(formData, 'itemDescription');
	const quantities = readStrings(formData, 'itemQuantity');
	const unitPrices = readStrings(formData, 'itemUnitPrice');
	const itemCount = Math.max(
		titles.length,
		descriptions.length,
		quantities.length,
		unitPrices.length
	);

	const items: InvoiceItemFormValues[] = [];
	for (let index = 0; index < itemCount; index += 1) {
		items.push({
			title: singleLine(titles[index] ?? ''),
			description: multiline(descriptions[index] ?? ''),
			quantity: singleLine(quantities[index] ?? ''),
			unitPrice: singleLine(unitPrices[index] ?? '')
		});
	}

	return {
		clientId: singleLine(readString(formData, 'clientId')),
		template: singleLine(readString(formData, 'template')),
		language: singleLine(readString(formData, 'language')) || DEFAULT_INVOICE_LANGUAGE,
		statusLabel: singleLine(readString(formData, 'statusLabel')),
		issueDate: singleLine(readString(formData, 'issueDate')),
		dueDateLabel: singleLine(readString(formData, 'dueDateLabel')),
		taxMode: readString(formData, 'taxMode') === 'tax' ? 'tax' : 'none',
		taxRate: singleLine(readString(formData, 'taxRate')),
		terms: multiline(readString(formData, 'terms')),
		paymentInstructions: multiline(readString(formData, 'paymentInstructions')),
		notes: multiline(readString(formData, 'notes')),
		balanceEnabled: formData.get('balanceEnabled') !== null,
		balanceLabel: singleLine(readString(formData, 'balanceLabel')),
		balanceAmount: singleLine(readString(formData, 'balanceAmount')),
		items
	};
}

/** Lists active clients, plus one current client when editing a draft linked to an archived client. */
export function getClientOptions(currentClientId?: number): InvoiceClientOption[] {
	const active = isNull(clients.archivedAt);
	const rows = db
		.select({
			id: clients.id,
			name: clients.name,
			company: clients.company,
			archivedAt: clients.archivedAt
		})
		.from(clients)
		.where(currentClientId === undefined ? active : or(active, eq(clients.id, currentClientId)))
		.orderBy(sql`lower(${clients.name})`, asc(clients.id))
		.all();

	return rows.map((row) => ({
		id: row.id,
		name: row.name,
		company: row.company,
		archived: row.archivedAt !== null
	}));
}

export function createEmptyInvoiceFormValues(
	template: InvoiceTemplateId = DEFAULT_INVOICE_TEMPLATE,
	language: InvoiceLanguage = DEFAULT_INVOICE_LANGUAGE
): InvoiceFormValues {
	return {
		clientId: '',
		template,
		language,
		statusLabel: '',
		issueDate: getTodayIsoDate(),
		dueDateLabel: DEFAULT_DUE_DATE_LABEL,
		taxMode: 'none',
		taxRate: '',
		terms: '',
		paymentInstructions: '',
		notes: '',
		balanceEnabled: false,
		balanceLabel: '',
		balanceAmount: '',
		items: [{ title: '', description: '', quantity: '1', unitPrice: '' }]
	};
}

export function toInvoiceFormValues(
	invoice: Pick<
		Invoice,
		| 'clientId'
		| 'template'
		| 'language'
		| 'statusLabel'
		| 'issueDate'
		| 'dueDateLabel'
		| 'taxRateBps'
		| 'balanceLabel'
		| 'balanceCents'
		| 'terms'
		| 'paymentInstructions'
		| 'notes'
	>,
	items: Pick<InvoiceItem, 'title' | 'description' | 'quantityMilli' | 'unitPriceCents'>[]
): InvoiceFormValues {
	const hasTax = invoice.taxRateBps > 0;
	const hasBalance = invoice.balanceLabel !== null || invoice.balanceCents !== null;

	return {
		clientId: String(invoice.clientId),
		template: isInvoiceTemplateId(invoice.template) ? invoice.template : DEFAULT_INVOICE_TEMPLATE,
		language: isInvoiceLanguage(invoice.language) ? invoice.language : DEFAULT_INVOICE_LANGUAGE,
		statusLabel: invoice.statusLabel,
		issueDate: invoice.issueDate,
		dueDateLabel: invoice.dueDateLabel,
		taxMode: hasTax ? 'tax' : 'none',
		taxRate: hasTax ? formatTaxRateBps(invoice.taxRateBps) : '',
		terms: invoice.terms,
		paymentInstructions: invoice.paymentInstructions,
		notes: invoice.notes,
		balanceEnabled: hasBalance,
		balanceLabel: invoice.balanceLabel ?? '',
		balanceAmount: invoice.balanceCents !== null ? formatCentsInput(invoice.balanceCents) : '',
		items: items.map((item) => ({
			title: item.title,
			description: item.description,
			quantity: formatQuantityMilli(item.quantityMilli),
			unitPrice: formatCentsInput(item.unitPriceCents)
		}))
	};
}

export function validateInvoiceForm(
	values: InvoiceFormValues,
	allowedClientIds: ReadonlySet<number>
): InvoiceValidationResult {
	const errors: InvoiceFormErrors = {};
	const itemErrors: Record<number, InvoiceItemFormErrors> = {};

	let parsedClientId: number | null = null;
	if (!values.clientId) {
		errors.clientId = 'Choose a client.';
	} else {
		const clientId = Number(values.clientId);
		if (!Number.isSafeInteger(clientId) || clientId <= 0) {
			errors.clientId = 'Choose a client.';
		} else if (!allowedClientIds.has(clientId)) {
			errors.clientId = 'Choose an active client.';
		} else {
			parsedClientId = clientId;
		}
	}

	let parsedTemplate: InvoiceTemplateId | null = null;
	if (!isInvoiceTemplateId(values.template)) {
		errors.template = 'Choose a valid invoice template.';
	} else {
		parsedTemplate = values.template;
	}

	let parsedLanguage: InvoiceLanguage | null = null;
	if (!isInvoiceLanguage(values.language)) {
		errors.language = 'Choose a valid invoice language.';
	} else {
		parsedLanguage = values.language;
	}

	if (values.statusLabel.length > INVOICE_LIMITS.statusLabel) {
		errors.statusLabel = `Status label must be ${INVOICE_LIMITS.statusLabel} characters or fewer.`;
	}

	if (!values.issueDate) {
		errors.issueDate = 'Enter an issue date.';
	} else if (!isValidIsoDate(values.issueDate)) {
		errors.issueDate = 'Enter a valid issue date.';
	}

	if (!values.dueDateLabel) {
		errors.dueDateLabel = 'Enter a due date or payment term.';
	} else if (values.dueDateLabel.length > INVOICE_LIMITS.dueDateLabel) {
		errors.dueDateLabel = `Due date text must be ${INVOICE_LIMITS.dueDateLabel} characters or fewer.`;
	}

	let taxRateBps = 0;
	if (values.taxMode === 'tax') {
		const parsedRate = parseTaxRateBps(values.taxRate);
		if (parsedRate === null) {
			errors.taxRate = 'Enter a tax rate from 0.01 to 100 with up to two decimals.';
		} else if (parsedRate === 0) {
			errors.taxRate = 'Enter a tax rate greater than 0.';
		} else {
			taxRateBps = parsedRate;
		}
	}

	if (values.terms.length > INVOICE_LIMITS.terms) {
		errors.terms = `Terms must be ${INVOICE_LIMITS.terms} characters or fewer.`;
	}
	if (values.paymentInstructions.length > INVOICE_LIMITS.paymentInstructions) {
		errors.paymentInstructions = `Payment instructions must be ${INVOICE_LIMITS.paymentInstructions} characters or fewer.`;
	}
	if (values.notes.length > INVOICE_LIMITS.notes) {
		errors.notes = `Notes must be ${INVOICE_LIMITS.notes} characters or fewer.`;
	}

	const preparedItems: PreparedInvoiceItem[] = [];

	if (values.items.length === 0) {
		errors.items = 'Add at least one line item.';
	} else if (values.items.length > INVOICE_LIMITS.itemCount) {
		errors.items = `An invoice can have at most ${INVOICE_LIMITS.itemCount} line items.`;
	} else {
		values.items.forEach((item, index) => {
			const currentErrors: InvoiceItemFormErrors = {};

			if (!item.title) {
				currentErrors.title = 'Enter an item title.';
			} else if (item.title.length > INVOICE_LIMITS.itemTitle) {
				currentErrors.title = `Title must be ${INVOICE_LIMITS.itemTitle} characters or fewer.`;
			}

			if (item.description.length > INVOICE_LIMITS.itemDescription) {
				currentErrors.description = `Description must be ${INVOICE_LIMITS.itemDescription} characters or fewer.`;
			}

			const quantityMilli = parseQuantityMilli(item.quantity);
			if (quantityMilli === null) {
				currentErrors.quantity =
					'Enter a quantity from 0.001 to 1,000,000 with up to three decimals.';
			} else if (quantityMilli === 0) {
				currentErrors.quantity = 'Quantity must be greater than 0.';
			}

			const unitPriceCents = parsePriceCents(item.unitPrice);
			if (unitPriceCents === null) {
				currentErrors.unitPrice =
					'Enter a unit price from 0.00 to 999,999.99 with up to two decimals.';
			}

			let amountCents: number | null = null;
			if (quantityMilli !== null && quantityMilli > 0 && unitPriceCents !== null) {
				amountCents = calculateLineAmountCents(quantityMilli, unitPriceCents);
				if (amountCents === null) {
					currentErrors.unitPrice = 'Quantity × unit price is too large.';
				}
			}

			if (Object.keys(currentErrors).length > 0) {
				itemErrors[index] = currentErrors;
			} else if (quantityMilli !== null && unitPriceCents !== null && amountCents !== null) {
				preparedItems.push({
					position: index,
					title: item.title,
					description: item.description,
					quantityMilli,
					unitPriceCents,
					amountCents
				});
			}
		});
	}

	if (Object.keys(itemErrors).length > 0) {
		errors.itemErrors = itemErrors;
	}

	let subtotalCents: number | null = null;
	let taxCents: number | null = null;
	let totalCents: number | null = null;

	if (
		values.items.length > 0 &&
		values.items.length <= INVOICE_LIMITS.itemCount &&
		Object.keys(itemErrors).length === 0
	) {
		let subtotal = 0;
		let subtotalValid = true;
		for (const item of preparedItems) {
			subtotal += item.amountCents;
			if (!Number.isSafeInteger(subtotal) || subtotal > MAX_TOTAL_CENTS) {
				subtotalValid = false;
				break;
			}
		}

		if (!subtotalValid) {
			errors.items = 'The invoice subtotal is too large.';
		} else {
			subtotalCents = subtotal;
			if (!errors.taxRate) {
				const tax = calculateTaxCents(subtotal, taxRateBps);
				if (!Number.isSafeInteger(tax) || tax > MAX_TOTAL_CENTS) {
					errors.items = 'The invoice tax total is too large.';
				} else if (subtotal + tax > MAX_TOTAL_CENTS) {
					errors.items = 'The invoice total is too large.';
				} else {
					taxCents = tax;
					totalCents = subtotal + tax;
				}
			}
		}
	}

	let balanceLabel: string | null = null;
	let balanceCents: number | null = null;

	if (values.balanceEnabled) {
		balanceLabel = values.balanceLabel;
		if (!balanceLabel) {
			errors.balanceLabel = 'Enter a label for the balance reminder.';
		} else if (balanceLabel.length > INVOICE_LIMITS.balanceLabel) {
			errors.balanceLabel = `Balance label must be ${INVOICE_LIMITS.balanceLabel} characters or fewer.`;
		}

		const parsedBalance = parsePriceCents(values.balanceAmount);
		if (parsedBalance === null) {
			errors.balanceAmount = 'Enter a balance amount from 0.00 to 999,999.99.';
		} else if (parsedBalance === 0) {
			errors.balanceAmount = 'Enter a balance greater than 0.00.';
		} else {
			balanceCents = parsedBalance;
			if (
				totalCents !== null &&
				!errors.taxRate &&
				!errors.balanceLabel &&
				parsedBalance > totalCents
			) {
				errors.balanceAmount = `Balance cannot exceed the invoice total (${formatMoney(totalCents)}).`;
			}
		}
	}

	if (
		Object.keys(errors).length > 0 ||
		parsedClientId === null ||
		parsedTemplate === null ||
		parsedLanguage === null ||
		subtotalCents === null ||
		taxCents === null ||
		totalCents === null
	) {
		return { errors, data: null };
	}

	return {
		errors,
		data: {
			clientId: parsedClientId,
			template: parsedTemplate,
			language: parsedLanguage,
			statusLabel: values.statusLabel,
			issueDate: values.issueDate,
			dueDateLabel: values.dueDateLabel,
			taxRateBps,
			subtotalCents,
			taxCents,
			totalCents,
			balanceLabel,
			balanceCents,
			terms: values.terms,
			paymentInstructions: values.paymentInstructions,
			notes: values.notes,
			items: preparedItems
		}
	};
}
