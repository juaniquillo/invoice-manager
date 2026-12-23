import { error } from '@sveltejs/kit';
import { isInvoiceLanguage, isInvoiceTemplateId } from '../../../../lib/invoices';
import { createShowcaseInvoice } from '../../../../lib/showcase-invoice';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params }) => {
	if (process.env.SHOWCASE_CAPTURE !== '1') {
		error(404, 'Not found.');
	}
	if (!isInvoiceTemplateId(params.template) || !isInvoiceLanguage(params.language)) {
		error(404, 'Preview not found.');
	}

	return {
		invoice: createShowcaseInvoice(params.template, params.language)
	};
};
