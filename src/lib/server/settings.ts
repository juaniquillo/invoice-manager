import { eq } from 'drizzle-orm';
import { db } from './db/index';
import { settings } from './db/schema';

export interface BusinessSettings {
	issuerName: string;
	issuerAddress: string;
	issuerContact: string;
	issuerTaxId: string;
	issuerFooterName: string;
	invoicePrefix: string;
}

export const DEFAULT_BUSINESS_SETTINGS: BusinessSettings = {
	issuerName: '',
	issuerAddress: '',
	issuerContact: '',
	issuerTaxId: '',
	issuerFooterName: '',
	invoicePrefix: 'JQ'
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
			invoicePrefix: settings.invoicePrefix
		})
		.from(settings)
		.where(eq(settings.id, 1))
		.get();

	return values ?? { ...DEFAULT_BUSINESS_SETTINGS };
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
export function getDefaultInvoiceTemplate(): string {
	const value = db
		.select({ defaultTemplate: settings.defaultTemplate })
		.from(settings)
		.where(eq(settings.id, 1))
		.get()?.defaultTemplate;
	return value || 'classic';
}

/** Seed placeholders look like "[Your name or business name]". */
export function isBusinessProfileReady(business: BusinessSettings): boolean {
	const name = business.issuerName.trim();
	return name.length > 0 && !/^\[.*\]$/.test(name);
}
