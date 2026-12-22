import { fail } from '@sveltejs/kit';
import {
	DEFAULT_INVOICE_LANGUAGE,
	DEFAULT_INVOICE_TEMPLATE,
	isInvoiceLanguage,
	isInvoiceTemplateId,
	type InvoiceLanguage,
	type InvoiceTemplateId
} from '../../../lib/invoices';
import {
	getBusinessSettings,
	saveBusinessSettings,
	type BusinessSettings
} from '../../../lib/server/settings';
import type { Actions, PageServerLoad } from './$types';

const LIMITS = {
	issuerName: 120,
	issuerAddress: 300,
	issuerContact: 160,
	issuerTaxId: 120,
	issuerFooterName: 120
} as const;

interface SettingsFormValues {
	issuerName: string;
	issuerAddress: string;
	issuerContact: string;
	issuerTaxId: string;
	issuerFooterName: string;
	invoicePrefix: string;
	defaultTemplate: string;
	defaultInvoiceLanguage: string;
}

type FieldErrors = Partial<Record<keyof SettingsFormValues, string>>;

function readString(formData: FormData, key: string): string {
	const value = formData.get(key);
	return typeof value === 'string' ? value : '';
}

function singleLine(value: string): string {
	return value.replace(/\s+/g, ' ').trim();
}

function multiline(value: string): string {
	return value.replace(/\r\n?/g, '\n').trim();
}

export const load: PageServerLoad = () => {
	return { settings: getBusinessSettings() };
};

export const actions: Actions = {
	default: async ({ request }) => {
		const formData = await request.formData();

		const values: SettingsFormValues = {
			issuerName: singleLine(readString(formData, 'issuerName')),
			issuerAddress: multiline(readString(formData, 'issuerAddress')),
			issuerContact: singleLine(readString(formData, 'issuerContact')),
			issuerTaxId: singleLine(readString(formData, 'issuerTaxId')),
			issuerFooterName: singleLine(readString(formData, 'issuerFooterName')),
			invoicePrefix: singleLine(readString(formData, 'invoicePrefix')).toUpperCase(),
			defaultTemplate: singleLine(readString(formData, 'defaultTemplate')),
			defaultInvoiceLanguage: singleLine(readString(formData, 'defaultInvoiceLanguage'))
		};

		const errors: FieldErrors = {};

		if (!values.issuerName) {
			errors.issuerName = 'Enter your business name or your name.';
		} else if (values.issuerName.length > LIMITS.issuerName) {
			errors.issuerName = `Business name must be ${LIMITS.issuerName} characters or fewer.`;
		}

		if (values.issuerAddress.length > LIMITS.issuerAddress) {
			errors.issuerAddress = `Address must be ${LIMITS.issuerAddress} characters or fewer.`;
		}

		if (values.issuerContact.length > LIMITS.issuerContact) {
			errors.issuerContact = `Contact line must be ${LIMITS.issuerContact} characters or fewer.`;
		}

		if (values.issuerTaxId.length > LIMITS.issuerTaxId) {
			errors.issuerTaxId = `Tax ID line must be ${LIMITS.issuerTaxId} characters or fewer.`;
		}

		if (values.issuerFooterName.length > LIMITS.issuerFooterName) {
			errors.issuerFooterName = `Footer name must be ${LIMITS.issuerFooterName} characters or fewer.`;
		}

		if (!/^[A-Z0-9]{2,10}$/.test(values.invoicePrefix)) {
			errors.invoicePrefix = 'Use 2–10 letters or digits, with no spaces or hyphens.';
		}

		if (!isInvoiceTemplateId(values.defaultTemplate)) {
			errors.defaultTemplate = 'Choose a valid invoice template.';
		}

		if (!isInvoiceLanguage(values.defaultInvoiceLanguage)) {
			errors.defaultInvoiceLanguage = 'Choose a valid invoice language.';
		}

		if (Object.keys(errors).length > 0) {
			return fail(400, {
				values,
				errors,
				success: false,
				message: 'Please fix the highlighted fields.'
			});
		}

		const defaultTemplate: InvoiceTemplateId = isInvoiceTemplateId(values.defaultTemplate)
			? values.defaultTemplate
			: DEFAULT_INVOICE_TEMPLATE;
		const defaultInvoiceLanguage: InvoiceLanguage = isInvoiceLanguage(values.defaultInvoiceLanguage)
			? values.defaultInvoiceLanguage
			: DEFAULT_INVOICE_LANGUAGE;
		const settingsToSave: BusinessSettings = {
			...values,
			defaultTemplate,
			defaultInvoiceLanguage
		};
		saveBusinessSettings(settingsToSave);

		return {
			values,
			errors,
			success: true,
			message: 'Settings saved.'
		};
	}
};
