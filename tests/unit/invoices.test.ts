import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
	DEFAULT_INVOICE_LANGUAGE,
	DEFAULT_INVOICE_TEMPLATE,
	INVOICE_LANGUAGES,
	INVOICE_TEMPLATES,
	MAX_QUANTITY_MILLI,
	MAX_TOTAL_CENTS,
	MAX_UNIT_PRICE_CENTS,
	calculateLineAmountCents,
	calculateTaxCents,
	formatCentsInput,
	formatInvoiceNumber,
	formatIsoDate,
	formatLongIsoDate,
	formatMoney,
	formatQuantityMilli,
	formatTaxRateBps,
	getInvoiceIssueYear,
	getInvoiceLabels,
	getInvoiceLanguageMeta,
	getInvoiceTemplateMeta,
	getTodayIsoDate,
	isInvoiceLanguage,
	isInvoiceTemplateId,
	isValidIsoDate,
	nextInvoiceNumber,
	parsePriceCents,
	parseQuantityMilli,
	parseTaxRateBps
} from '../../src/lib/invoices';

describe('quantity helpers', () => {
	test('parse decimal quantities into thousandths', () => {
		assert.equal(parseQuantityMilli('1'), 1000);
		assert.equal(parseQuantityMilli('1.5'), 1500);
		assert.equal(parseQuantityMilli('0.001'), 1);
		assert.equal(parseQuantityMilli('1000000'), MAX_QUANTITY_MILLI);
		assert.equal(parseQuantityMilli(' 2.250 '), 2250);
	});

	test('reject invalid quantities and values over the limit', () => {
		assert.equal(parseQuantityMilli('1000000.001'), null);
		assert.equal(parseQuantityMilli('1.2345'), null);
		assert.equal(parseQuantityMilli('-1'), null);
		assert.equal(parseQuantityMilli('1e3'), null);
		assert.equal(parseQuantityMilli(''), null);
	});

	test('format thousandths without unnecessary zeros', () => {
		assert.equal(formatQuantityMilli(1500), '1.5');
		assert.equal(formatQuantityMilli(1000), '1');
		assert.equal(formatQuantityMilli(1), '0.001');
		assert.equal(formatQuantityMilli(123400), '123.4');
	});
});

describe('price and money helpers', () => {
	test('parse plain, currency-prefixed, and comma-grouped prices', () => {
		assert.equal(parsePriceCents('2000'), 200000);
		assert.equal(parsePriceCents('2000.00'), 200000);
		assert.equal(parsePriceCents('2,000.00'), 200000);
		assert.equal(parsePriceCents('$1,234.56'), 123456);
		assert.equal(parsePriceCents('0'), 0);
		assert.equal(parsePriceCents('999999.99'), MAX_UNIT_PRICE_CENTS);
	});

	test('reject invalid prices and values over the limit', () => {
		assert.equal(parsePriceCents('1000000.00'), null);
		assert.equal(parsePriceCents('1.234'), null);
		assert.equal(parsePriceCents('1,23.00'), null);
		assert.equal(parsePriceCents('-1'), null);
		assert.equal(parsePriceCents('abc'), null);
	});

	test('format editable amounts and display money', () => {
		assert.equal(formatCentsInput(200000), '2000.00');
		assert.equal(formatCentsInput(5), '0.05');
		assert.equal(formatMoney(200000), 'USD 2,000.00');
		assert.equal(formatMoney(123456, 'USD'), 'USD 1,234.56');
	});
});

describe('tax rate helpers', () => {
	test('parse percentages into basis points', () => {
		assert.equal(parseTaxRateBps('11.5'), 1150);
		assert.equal(parseTaxRateBps('11.5%'), 1150);
		assert.equal(parseTaxRateBps('0.01'), 1);
		assert.equal(parseTaxRateBps('100'), 10000);
	});

	test('reject invalid rates', () => {
		assert.equal(parseTaxRateBps('100.01'), null);
		assert.equal(parseTaxRateBps('11.555'), null);
		assert.equal(parseTaxRateBps('-1'), null);
	});

	test('format basis points without trailing zeros', () => {
		assert.equal(formatTaxRateBps(1150), '11.5');
		assert.equal(formatTaxRateBps(1100), '11');
		assert.equal(formatTaxRateBps(1155), '11.55');
		assert.equal(formatTaxRateBps(1), '0.01');
	});
});

describe('line and tax calculations', () => {
	test('round line amounts half-up using integer math', () => {
		assert.equal(calculateLineAmountCents(1500, 100000), 150000);
		assert.equal(calculateLineAmountCents(1500, 33333), 50000);
		assert.equal(calculateLineAmountCents(1, 500), 1);
		assert.equal(calculateLineAmountCents(1, 499), 0);
		assert.equal(calculateLineAmountCents(333, 5), 2);
	});

	test('reject overflowing line amounts and negative inputs', () => {
		assert.equal(calculateLineAmountCents(999_999_999, 99_999_999), null);
		assert.equal(calculateLineAmountCents(MAX_QUANTITY_MILLI, MAX_UNIT_PRICE_CENTS), null);
		assert.equal(calculateLineAmountCents(-1, 100), null);
		assert.equal(calculateLineAmountCents(1000, -1), null);
	});

	test('round tax half-up and respect the maximum total', () => {
		assert.equal(calculateTaxCents(200000, 1150), 23000);
		assert.equal(calculateTaxCents(180600, 1150), 20769);
		assert.equal(calculateTaxCents(1, 5000), 1);
		assert.equal(calculateTaxCents(1, 4999), 0);
		assert.equal(calculateTaxCents(MAX_TOTAL_CENTS, 10000), MAX_TOTAL_CENTS);
		assert.ok(Number.isNaN(calculateTaxCents(-1, 100)));
		assert.ok(Number.isNaN(calculateTaxCents(100, -1)));
	});
});

describe('date helpers', () => {
	test('validate real ISO dates', () => {
		assert.equal(isValidIsoDate('2026-12-21'), true);
		assert.equal(isValidIsoDate('2026-02-30'), false);
		assert.equal(isValidIsoDate('not-a-date'), false);
	});

	test('format dates in short, long, and local forms', () => {
		assert.equal(formatIsoDate('2026-12-09'), 'Dec 9, 2026');
		assert.equal(formatLongIsoDate('2026-12-09'), 'December 9, 2026');
		assert.equal(formatLongIsoDate('2026-12-21', 'es'), '21 de diciembre de 2026');
		assert.equal(formatIsoDate('not-a-date'), 'not-a-date');
		assert.equal(formatLongIsoDate('2026-02-30'), '2026-02-30');
		assert.match(getTodayIsoDate(new Date(2026, 11, 21, 23, 59)), /^2026-12-21$/);
	});
});

describe('invoice numbering helpers', () => {
	test('format numbers with three-digit padding', () => {
		assert.equal(formatInvoiceNumber('JQ', '2026', 1), 'JQ-2026-001');
		assert.equal(formatInvoiceNumber('JQ', '2026', 42), 'JQ-2026-042');
		assert.equal(formatInvoiceNumber('JQ', '2026', 1000), 'JQ-2026-1000');
		assert.equal(getInvoiceIssueYear('2026-12-21'), '2026');
	});

	test('find the next number within one prefix and year', () => {
		assert.equal(nextInvoiceNumber([], 'JQ', '2026'), 'JQ-2026-001');
		assert.equal(nextInvoiceNumber(['HDLC-2026-001'], 'JQ', '2026'), 'JQ-2026-001');
		assert.equal(
			nextInvoiceNumber(['JQ-2026-001', 'JQ-2026-010', 'JQ-2026-002'], 'JQ', '2026'),
			'JQ-2026-011'
		);
	});

	test('ignore other years, prefixes, malformed suffixes, and nulls', () => {
		assert.equal(
			nextInvoiceNumber(
				['JQ-2025-099', 'ABC-2026-099', 'JQ-2026-abc', 'JQ-2026-', null],
				'JQ',
				'2026'
			),
			'JQ-2026-001'
		);
	});
});

describe('template metadata', () => {
	test('list five distinct templates and default to Classic', () => {
		assert.equal(DEFAULT_INVOICE_TEMPLATE, 'classic');
		assert.deepEqual(
			INVOICE_TEMPLATES.map((template) => template.id),
			['classic', 'minimal', 'editorial', 'studio', 'ledger']
		);
		assert.deepEqual(
			INVOICE_TEMPLATES.map((template) => template.name),
			['Classic', 'Minimal', 'Editorial', 'Studio', 'Ledger']
		);
	});

	test('validate IDs and fall back to Classic metadata', () => {
		for (const template of INVOICE_TEMPLATES) {
			assert.equal(isInvoiceTemplateId(template.id), true);
		}
		assert.equal(isInvoiceTemplateId('neon'), false);
		assert.equal(isInvoiceTemplateId(''), false);
		assert.equal(getInvoiceTemplateMeta('minimal').name, 'Minimal');
		assert.equal(getInvoiceTemplateMeta('unknown').id, 'classic');
	});
});

describe('invoice language metadata and labels', () => {
	test('list English and Spanish with English as the fallback', () => {
		assert.equal(DEFAULT_INVOICE_LANGUAGE, 'en');
		assert.deepEqual(
			INVOICE_LANGUAGES.map((language) => language.id),
			['en', 'es']
		);
		assert.deepEqual(
			INVOICE_LANGUAGES.map((language) => language.name),
			['English', 'Spanish']
		);
		assert.equal(isInvoiceLanguage('en'), true);
		assert.equal(isInvoiceLanguage('es'), true);
		assert.equal(isInvoiceLanguage('fr'), false);
		assert.equal(getInvoiceLanguageMeta('es').name, 'Spanish');
		assert.equal(getInvoiceLanguageMeta('unknown').id, 'en');
	});

	test('provide translated document labels and fall back to English', () => {
		const english = getInvoiceLabels('en');
		assert.equal(english.invoice, 'Invoice');
		assert.equal(english.billTo, 'Bill to');
		assert.equal(english.description, 'Description');
		assert.equal(english.qty, 'Qty');
		assert.equal(english.tax, 'Tax (IVU)');
		assert.equal(english.notIncluded, 'Not included');
		assert.equal(english.totalDue, 'Total due');
		assert.equal(english.unnumbered, 'Unnumbered');
		assert.equal(english.voidWatermark, 'VOID');

		const spanish = getInvoiceLabels('es');
		assert.equal(spanish.invoice, 'Factura');
		assert.equal(spanish.billTo, 'Facturar a');
		assert.equal(spanish.description, 'Descripción');
		assert.equal(spanish.qty, 'Cant.');
		assert.equal(spanish.terms, 'Condiciones');
		assert.equal(spanish.payment, 'Pago');
		assert.equal(spanish.notes, 'Notas');
		assert.equal(spanish.tax, 'IVU');
		assert.equal(spanish.notIncluded, 'No incluido');
		assert.equal(spanish.totalDue, 'Total a pagar');
		assert.equal(spanish.unnumbered, 'Sin número');
		assert.equal(spanish.draftWatermark, 'BORRADOR');
		assert.equal(spanish.voidWatermark, 'ANULADA');

		assert.deepEqual(getInvoiceLabels('fr'), english);
	});
});
