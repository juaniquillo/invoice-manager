PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__backup_invoice_items` AS SELECT * FROM `invoice_items`;--> statement-breakpoint
DELETE FROM `invoice_items`;--> statement-breakpoint
CREATE TABLE `__new_invoices` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`client_id` integer NOT NULL,
	`number` text,
	`status` text DEFAULT 'draft' NOT NULL,
	`status_label` text DEFAULT '' NOT NULL,
	`template` text DEFAULT 'classic' NOT NULL,
	`issue_date` text NOT NULL,
	`due_date_label` text DEFAULT 'Due on receipt' NOT NULL,
	`currency` text DEFAULT 'USD' NOT NULL,
	`tax_rate_bps` integer DEFAULT 0 NOT NULL,
	`subtotal_cents` integer DEFAULT 0 NOT NULL,
	`tax_cents` integer DEFAULT 0 NOT NULL,
	`total_cents` integer DEFAULT 0 NOT NULL,
	`balance_label` text,
	`balance_cents` integer,
	`terms` text DEFAULT '' NOT NULL,
	`payment_instructions` text DEFAULT '' NOT NULL,
	`notes` text DEFAULT '' NOT NULL,
	`issuer_snapshot` text,
	`client_snapshot` text,
	`issued_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`client_id`) REFERENCES `clients`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "invoices_status_check" CHECK("__new_invoices"."status" in ('draft', 'issued')),
	CONSTRAINT "invoices_tax_rate_bps_check" CHECK("__new_invoices"."tax_rate_bps" between 0 and 10000)
);
--> statement-breakpoint
INSERT INTO `__new_invoices`("id", "client_id", "number", "status", "status_label", "template", "issue_date", "due_date_label", "currency", "tax_rate_bps", "subtotal_cents", "tax_cents", "total_cents", "balance_label", "balance_cents", "terms", "payment_instructions", "notes", "issuer_snapshot", "client_snapshot", "issued_at", "created_at", "updated_at") SELECT "id", "client_id", "number", "status", "status_label", "template", "issue_date", "due_date_label", "currency", "tax_rate_bps", "subtotal_cents", "tax_cents", "total_cents", "balance_label", "balance_cents", "terms", "payment_instructions", "notes", "issuer_snapshot", "client_snapshot", "issued_at", "created_at", "updated_at" FROM `invoices`;--> statement-breakpoint
DROP TABLE `invoices`;--> statement-breakpoint
ALTER TABLE `__new_invoices` RENAME TO `invoices`;--> statement-breakpoint
INSERT INTO `invoice_items` ("id", "invoice_id", "position", "title", "description", "quantity_milli", "unit_price_cents", "amount_cents") SELECT "id", "invoice_id", "position", "title", "description", "quantity_milli", "unit_price_cents", "amount_cents" FROM `__backup_invoice_items`;--> statement-breakpoint
DROP TABLE `__backup_invoice_items`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `invoices_client_id_idx` ON `invoices` (`client_id`);--> statement-breakpoint
CREATE INDEX `invoices_status_idx` ON `invoices` (`status`);--> statement-breakpoint
CREATE UNIQUE INDEX `invoices_number_unique` ON `invoices` (`number`);