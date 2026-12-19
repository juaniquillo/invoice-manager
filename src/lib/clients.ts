export interface ClientFormValues {
	name: string;
	company: string;
	address: string;
	email: string;
}

export type ClientFormErrors = Partial<Record<keyof ClientFormValues, string>>;

export const CLIENT_LIMITS = {
	name: 120,
	company: 120,
	address: 300,
	email: 160
} as const;
