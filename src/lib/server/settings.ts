import { eq } from 'drizzle-orm';
import {
	DEFAULT_INVOICE_LANGUAGE,
	DEFAULT_INVOICE_TEMPLATE,
	isInvoiceLanguage,
	isInvoiceTemplateId,
	type InvoiceLanguage,
	type InvoiceTemplateId
} from '../invoices';
import { db } from './db/index';
import { settings } from './db/schema';

export interface BusinessSettings {
	issuerName: string;
	issuerAddress: string;
	issuerContact: string;
	issuerTaxId: string;
	issuerFooterName: string;
	invoicePrefix: string;
	defaultTemplate: InvoiceTemplateId;
	defaultInvoiceLanguage: InvoiceLanguage;
}

export const DEFAULT_BUSINESS_SETTINGS: BusinessSettings = {
	issuerName: '',
	issuerAddress: '',
	issuerContact: '',
	issuerTaxId: '',
	issuerFooterName: '',
	invoicePrefix: 'JQ',
	defaultTemplate: DEFAULT_INVOICE_TEMPLATE,
	defaultInvoiceLanguage: DEFAULT_INVOICE_LANGUAGE
};

/** Reads the singleton settings row, falling back to safe defaults if it is missing. */
export function getBusinessSettings(): BusinessSettings {
	const values = db
		.select({
			issuerName: settings.issuerName,
			issuerAddress: settings.issuerAddress,
			issuerContact: settings.issuerContact,
			issuerTaxId: settings.issuerTaxId,
			issuerFooterName: settings.issuerFooterName,
			invoicePrefix: settings.invoicePrefix,
			defaultTemplate: settings.defaultTemplate,
			defaultInvoiceLanguage: settings.defaultInvoiceLanguage
		})
		.from(settings)
		.where(eq(settings.id, 1))
		.get();

	if (!values) return { ...DEFAULT_BUSINESS_SETTINGS };

	return {
		...values,
		defaultTemplate: isInvoiceTemplateId(values.defaultTemplate)
			? values.defaultTemplate
			: DEFAULT_INVOICE_TEMPLATE,
		defaultInvoiceLanguage: isInvoiceLanguage(values.defaultInvoiceLanguage)
			? values.defaultInvoiceLanguage
			: DEFAULT_INVOICE_LANGUAGE
	};
}

/** Inserts or updates the singleton settings row (id = 1). */
export function saveBusinessSettings(values: BusinessSettings): void {
	const now = new Date();

	db.insert(settings)
		.values({ id: 1, ...values })
		.onConflictDoUpdate({
			target: settings.id,
			set: { ...values, updatedAt: now }
		})
		.run();
}

/** Uses the configured default template, or Classic when settings have not been loaded. */
export function getDefaultInvoiceTemplate(): InvoiceTemplateId {
	return getBusinessSettings().defaultTemplate;
}

/** Seed placeholders look like "[Your name or business name]". */
export function isBusinessProfileReady(business: BusinessSettings): boolean {
	const name = business.issuerName.trim();
	return name.length > 0 && !/^\[.*\]$/.test(name);
}
