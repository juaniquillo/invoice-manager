CREATE TABLE `clients` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`company` text DEFAULT '' NOT NULL,
	`address` text DEFAULT '' NOT NULL,
	`email` text DEFAULT '' NOT NULL,
	`archived_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `invoice_items` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`invoice_id` integer NOT NULL,
	`position` integer NOT NULL,
	`title` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`quantity_milli` integer DEFAULT 1000 NOT NULL,
	`unit_price_cents` integer NOT NULL,
	`amount_cents` integer NOT NULL,
	FOREIGN KEY (`invoice_id`) REFERENCES `invoices`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `invoice_items_invoice_position_unique` ON `invoice_items` (`invoice_id`,`position`);--> statement-breakpoint
CREATE TABLE `invoices` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`client_id` integer NOT NULL,
	`number` text,
	`status` text DEFAULT 'draft' NOT NULL,
	`status_label` text DEFAULT '' NOT NULL,
	`template` text DEFAULT 'classic' NOT NULL,
	`issue_date` text NOT NULL,
	`due_date_label` text DEFAULT 'Al recibir' NOT NULL,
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
	CONSTRAINT "invoices_status_check" CHECK("invoices"."status" in ('draft', 'issued')),
	CONSTRAINT "invoices_tax_rate_bps_check" CHECK("invoices"."tax_rate_bps" between 0 and 10000)
);
--> statement-breakpoint
CREATE INDEX `invoices_client_id_idx` ON `invoices` (`client_id`);--> statement-breakpoint
CREATE INDEX `invoices_status_idx` ON `invoices` (`status`);--> statement-breakpoint
CREATE UNIQUE INDEX `invoices_number_unique` ON `invoices` (`number`);--> statement-breakpoint
CREATE TABLE `settings` (
	`id` integer PRIMARY KEY NOT NULL,
	`issuer_name` text NOT NULL,
	`issuer_address` text DEFAULT '' NOT NULL,
	`issuer_contact` text DEFAULT '' NOT NULL,
	`issuer_tax_id` text DEFAULT '' NOT NULL,
	`issuer_footer_name` text DEFAULT '' NOT NULL,
	`invoice_prefix` text DEFAULT 'HDLC' NOT NULL,
	`default_template` text DEFAULT 'classic' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "settings_singleton_check" CHECK("settings"."id" = 1)
);
