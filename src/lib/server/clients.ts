import { CLIENT_LIMITS, type ClientFormErrors, type ClientFormValues } from '../clients';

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

export function readClientForm(formData: FormData): ClientFormValues {
	return {
		name: singleLine(readString(formData, 'name')),
		company: singleLine(readString(formData, 'company')),
		address: multiline(readString(formData, 'address')),
		email: singleLine(readString(formData, 'email'))
	};
}

export function validateClientForm(values: ClientFormValues): ClientFormErrors {
	const errors: ClientFormErrors = {};

	if (!values.name) {
		errors.name = 'Enter a client name.';
	} else if (values.name.length > CLIENT_LIMITS.name) {
		errors.name = `Client name must be ${CLIENT_LIMITS.name} characters or fewer.`;
	}

	if (values.company.length > CLIENT_LIMITS.company) {
		errors.company = `Company must be ${CLIENT_LIMITS.company} characters or fewer.`;
	}

	if (values.email.length > CLIENT_LIMITS.email) {
		errors.email = `Email must be ${CLIENT_LIMITS.email} characters or fewer.`;
	} else if (values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
		errors.email = 'Enter a valid email address.';
	}

	if (values.address.length > CLIENT_LIMITS.address) {
		errors.address = `Address must be ${CLIENT_LIMITS.address} characters or fewer.`;
	}

	return errors;
}

export function toClientFormValues(client: {
	name: string;
	company: string;
	address: string;
	email: string;
}): ClientFormValues {
	return {
		name: client.name,
		company: client.company,
		address: client.address,
		email: client.email
	};
}
