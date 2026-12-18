import { relations, sql } from 'drizzle-orm';
import { check, index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

/** Datos del emisor congelados cuando una factura se emite. */
export interface IssuerSnapshot {
	name: string;
	address: string;
	contact: string;
	taxId: string;
	footerName: string;
}

/** Datos del cliente congelados cuando una factura se emite. */
export interface ClientSnapshot {
	name: string;
	company: string;
	address: string;
	email: string;
}

const createdAtColumn = () =>
	integer('created_at', { mode: 'timestamp_ms' })
		.notNull()
		.$defaultFn(() => new Date());

const updatedAtColumn = () =>
	integer('updated_at', { mode: 'timestamp_ms' })
		.notNull()
		.$defaultFn(() => new Date());

/**
 * Configuración del negocio. Es una tabla de una sola fila: id = 1.
 * Los valores del emisor se copian a la factura al emitirla para que
 * cambiar la configuración no altere documentos ya emitidos.
 */
export const settings = sqliteTable(
	'settings',
	{
		id: integer('id').primaryKey(),
		issuerName: text('issuer_name').notNull(),
		issuerAddress: text('issuer_address').notNull().default(''),
		issuerContact: text('issuer_contact').notNull().default(''),
		issuerTaxId: text('issuer_tax_id').notNull().default(''),
		issuerFooterName: text('issuer_footer_name').notNull().default(''),
		invoicePrefix: text('invoice_prefix').notNull().default('HDLC'),
		defaultTemplate: text('default_template').notNull().default('classic'),
		createdAt: createdAtColumn(),
		updatedAt: updatedAtColumn()
	},
	(table) => [check('settings_singleton_check', sql`${table.id} = 1`)]
);

/**
 * Cuenta de administración. La aplicación solo permite un administrador,
 * pero la tabla está preparada para más de una cuenta en el futuro.
 */
export const adminUsers = sqliteTable(
	'admin_users',
	{
		id: integer('id').primaryKey({ autoIncrement: true }),
		email: text('email').notNull(),
		passwordHash: text('password_hash').notNull(),
		createdAt: createdAtColumn(),
		updatedAt: updatedAtColumn()
	},
	(table) => [uniqueIndex('admin_users_email_unique').on(table.email)]
);

/**
 * Sesiones activas. Solo se guarda el hash SHA-256 del token que viaja
 * en la cookie; el token original nunca se almacena en la base de datos.
 */
export const sessions = sqliteTable(
	'sessions',
	{
		id: integer('id').primaryKey({ autoIncrement: true }),
		tokenHash: text('token_hash').notNull(),
		adminUserId: integer('admin_user_id')
			.notNull()
			.references(() => adminUsers.id, { onDelete: 'cascade' }),
		expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull(),
		createdAt: createdAtColumn()
	},
	(table) => [
		uniqueIndex('sessions_token_hash_unique').on(table.tokenHash),
		index('sessions_admin_user_id_idx').on(table.adminUserId),
		index('sessions_expires_at_idx').on(table.expiresAt)
	]
);

export const clients = sqliteTable('clients', {
	id: integer('id').primaryKey({ autoIncrement: true }),
	name: text('name').notNull(),
	company: text('company').notNull().default(''),
	address: text('address').notNull().default(''),
	email: text('email').notNull().default(''),
	archivedAt: integer('archived_at', { mode: 'timestamp_ms' }),
	createdAt: createdAtColumn(),
	updatedAt: updatedAtColumn()
});

/**
 * Una factura en borrador (status = 'draft') se puede editar.
 * Al emitirla (status = 'issued') recibe número y deja de ser editable.
 */
export const invoices = sqliteTable(
	'invoices',
	{
		id: integer('id').primaryKey({ autoIncrement: true }),
		clientId: integer('client_id')
			.notNull()
			.references(() => clients.id, { onDelete: 'restrict' }),
		number: text('number'),
		status: text('status', { enum: ['draft', 'issued'] as const })
			.notNull()
			.default('draft'),
		statusLabel: text('status_label').notNull().default(''),
		template: text('template').notNull().default('classic'),
		issueDate: text('issue_date').notNull(),
		dueDateLabel: text('due_date_label').notNull().default('Al recibir'),
		currency: text('currency').notNull().default('USD'),
		taxRateBps: integer('tax_rate_bps').notNull().default(0),
		subtotalCents: integer('subtotal_cents').notNull().default(0),
		taxCents: integer('tax_cents').notNull().default(0),
		totalCents: integer('total_cents').notNull().default(0),
		balanceLabel: text('balance_label'),
		balanceCents: integer('balance_cents'),
		terms: text('terms').notNull().default(''),
		paymentInstructions: text('payment_instructions').notNull().default(''),
		notes: text('notes').notNull().default(''),
		issuerSnapshot: text('issuer_snapshot', { mode: 'json' }).$type<IssuerSnapshot>(),
		clientSnapshot: text('client_snapshot', { mode: 'json' }).$type<ClientSnapshot>(),
		issuedAt: integer('issued_at', { mode: 'timestamp_ms' }),
		createdAt: createdAtColumn(),
		updatedAt: updatedAtColumn()
	},
	(table) => [
		index('invoices_client_id_idx').on(table.clientId),
		index('invoices_status_idx').on(table.status),
		uniqueIndex('invoices_number_unique').on(table.number),
		check('invoices_status_check', sql`${table.status} in ('draft', 'issued')`),
		check('invoices_tax_rate_bps_check', sql`${table.taxRateBps} between 0 and 10000`)
	]
);

/**
 * Líneas de una factura.
 * quantityMilli está en milésimas de unidad (1.5 -> 1500) para evitar
 * errores de punto flotante. Los importes están en centavos.
 */
export const invoiceItems = sqliteTable(
	'invoice_items',
	{
		id: integer('id').primaryKey({ autoIncrement: true }),
		invoiceId: integer('invoice_id')
			.notNull()
			.references(() => invoices.id, { onDelete: 'cascade' }),
		position: integer('position').notNull(),
		title: text('title').notNull(),
		description: text('description').notNull().default(''),
		quantityMilli: integer('quantity_milli').notNull().default(1000),
		unitPriceCents: integer('unit_price_cents').notNull(),
		amountCents: integer('amount_cents').notNull()
	},
	(table) => [
		uniqueIndex('invoice_items_invoice_position_unique').on(table.invoiceId, table.position)
	]
);

export const adminUsersRelations = relations(adminUsers, ({ many }) => ({
	sessions: many(sessions)
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
	adminUser: one(adminUsers, {
		fields: [sessions.adminUserId],
		references: [adminUsers.id]
	})
}));

export const clientsRelations = relations(clients, ({ many }) => ({
	invoices: many(invoices)
}));

export const invoicesRelations = relations(invoices, ({ one, many }) => ({
	client: one(clients, {
		fields: [invoices.clientId],
		references: [clients.id]
	}),
	items: many(invoiceItems)
}));

export const invoiceItemsRelations = relations(invoiceItems, ({ one }) => ({
	invoice: one(invoices, {
		fields: [invoiceItems.invoiceId],
		references: [invoices.id]
	})
}));

export type Settings = typeof settings.$inferSelect;
export type AdminUser = typeof adminUsers.$inferSelect;
export type Session = typeof sessions.$inferSelect;
export type Client = typeof clients.$inferSelect;
export type NewClient = typeof clients.$inferInsert;
export type Invoice = typeof invoices.$inferSelect;
export type InvoiceItem = typeof invoiceItems.$inferSelect;
