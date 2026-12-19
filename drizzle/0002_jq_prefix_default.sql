PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_settings` (
	`id` integer PRIMARY KEY NOT NULL,
	`issuer_name` text NOT NULL,
	`issuer_address` text DEFAULT '' NOT NULL,
	`issuer_contact` text DEFAULT '' NOT NULL,
	`issuer_tax_id` text DEFAULT '' NOT NULL,
	`issuer_footer_name` text DEFAULT '' NOT NULL,
	`invoice_prefix` text DEFAULT 'JQ' NOT NULL,
	`default_template` text DEFAULT 'classic' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "settings_singleton_check" CHECK("__new_settings"."id" = 1)
);
--> statement-breakpoint
INSERT INTO `__new_settings`("id", "issuer_name", "issuer_address", "issuer_contact", "issuer_tax_id", "issuer_footer_name", "invoice_prefix", "default_template", "created_at", "updated_at") SELECT "id", "issuer_name", "issuer_address", "issuer_contact", "issuer_tax_id", "issuer_footer_name", "invoice_prefix", "default_template", "created_at", "updated_at" FROM `settings`;--> statement-breakpoint
DROP TABLE `settings`;--> statement-breakpoint
ALTER TABLE `__new_settings` RENAME TO `settings`;--> statement-breakpoint
PRAGMA foreign_keys=ON;