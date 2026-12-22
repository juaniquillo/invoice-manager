ALTER TABLE `invoices` ADD `language` text DEFAULT 'en' NOT NULL;--> statement-breakpoint
ALTER TABLE `settings` ADD `default_invoice_language` text DEFAULT 'en' NOT NULL;