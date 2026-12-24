# Architecture

[Docs index](README.md) · [Project README](../README.md)

## Database

- The local database lives at `data/invoices.sqlite` and is not versioned. Override its location with the `DATABASE_PATH` environment variable.
- `src/lib/server/db/schema.ts` defines the tables with Drizzle ORM.
- `src/lib/server/db/client.ts` opens SQLite, enables WAL, foreign keys, and `busy_timeout`, and creates the Drizzle client.
- `src/lib/server/db/index.ts` exposes the connection used by the application.
- `drizzle/` contains the generated SQL migrations; these are versioned.
- `scripts/seed.ts` loads the initial settings (invoice prefix `JQ`), the sample client, and legacy invoice `HDLC-2026-001`.
- `scripts/create-admin.ts` creates the administrator account.
- `admin_users` stores the email and Argon2id hash of the password; `sessions` stores only the SHA-256 hash of the session token, its expiry, and the associated administrator.

Amounts are stored in **cents** (integers). Quantities are stored in **thousandths of a unit** (`1.5` is stored as `1500`). Line amounts multiply thousandths by cents and round half-up to whole cents using integer arithmetic. Tax rates are stored in **basis points** (`11.5%` is `1150`); tax is rounded half-up in the same way. A draft stores its calculated subtotal, tax, and total, a null invoice number, and null issuer/client snapshots until it is issued. Each invoice stores its `language` (`en` or `es`, default `en`), and Settings stores the default language for new drafts (`default_invoice_language`, default `en`).

When an invoice is issued, the issuer and client details are copied onto the row as JSON snapshots so editing settings or a client later does not alter documents that have already been issued. The issue action requires the confirmation field before calling the issuing transaction. Issuing then runs in an immediate SQLite transaction: it rechecks the draft, profile readiness, and line items, recalculates subtotal/tax/total from the stored line amounts, and allocates the next number for the current prefix and the issue date’s year. Numbers are independent per prefix and year (`JQ-2026-001`, `JQ-2025-001`, `ABC-2026-001`); legacy formats such as `HDLC-2026-001` are ignored. The unique index on `invoices.number` is the final safety net against duplicates.

Voiding stores `voided_at` and an optional `void_reason` on the issued row. It never deletes the invoice, changes its number, or edits its snapshots/items, so voided invoices stay out of active issued counts while their numbers remain unavailable for reuse. Replacement drafts are copied in an immediate transaction with fresh item IDs, no number, and no snapshots.

## Authentication

- Passwords are protected with **Argon2id**. Only the hash is stored in SQLite.
- Signing in generates a random 32-byte token. The `admin_session` cookie carries the token; the database keeps only its SHA-256 hash. Sessions expire after 30 days.
- The cookie is `HttpOnly` and `SameSite=Lax`. `Secure` is set only when the request origin uses HTTPS, so LAN access over plain HTTP still keeps a login session while HTTPS deployments use Secure cookies.
- `src/hooks.server.ts` validates the cookie on each request, populates `event.locals.admin` and `event.locals.session`, redirects to `/login` when `/admin` is accessed without a session, and clears invalid cookies.
- The **Sign out** button deletes the session from the database and clears the cookie.

## Project structure

- `.github/workflows/ci.yml` — GitHub Actions workflow that lints and runs the full verification suite on pushes and pull requests.
- `AGENTS.md` — repository conventions and invariants for coding agents.
- `docs/` — user and contributor documentation: [guide](guide.md), [backups](backups.md), [development](development.md), and this architecture map.
- `LICENSE` — MIT license text.
- `src/routes/+layout.svelte` — root layout; imports the global styles and favicon and initializes theme listeners.
- `src/app.html` — document shell, including the early `color-scheme` meta and inline stored-theme bootstrap to prevent theme flashes.
- `src/routes/+page.svelte` — public landing page with the live template/language invoice showcase, feature highlights, workflow, and local-first details.
- `src/routes/login/` — sign-in form and its server action.
- `src/routes/admin/+layout.server.ts` and `+layout.svelte` — protected admin shell, sidebar navigation, and sign-out form.
- `src/routes/admin/+page.server.ts` and `+page.svelte` — overview with live counts, links, and business profile status.
- `src/routes/admin/invoices/` — searchable invoice list with status filters, new draft route, draft edit/issue/delete route, read-only draft preview route, and the read-only issued invoice preview/download route.
- `src/routes/showcase/` — capture-only invoice preview route used by the headless image generator; returns 404 unless `SHOWCASE_CAPTURE=1`.
- `src/routes/admin/clients/` — client list/search, new client, and edit/archive/restore routes.
- `src/routes/admin/settings/` — business settings form, validation, and upsert action.
- `src/hooks.server.ts` — route protection and loading the session into `event.locals`.
- `src/app.css` — fixed invoice/brand palette, adaptive `light-dark()` app tokens, color-scheme mapping, global styles, and enforced light invoice/print surfaces.
- `src/lib/theme.ts` — system-preference theme resolution, persistent override toggling, cross-tab sync, and browser color updates.
- `src/lib/invoices.ts` — shared invoice form types, limits, template and language metadata, English/Spanish document label registry, number/date parsers, invoice-number helpers, cent-based calculations, and formatting helpers including localized long dates.
- `src/lib/server/invoices.ts` — invoice form reading, server-side validation, client options, and database-to-form mapping.
- `src/lib/server/invoice-documents.ts` — shared document data builder and line-item loader used by both draft and issued previews.
- `src/lib/server/issuing.ts` — transactional draft issuing, profile readiness gate, number allocation, total recalculation, and issuer/client snapshot freezing.
- `src/lib/server/voiding.ts` — transactional voiding and replacement-draft cloning while preserving original numbers and records.
- `src/lib/components/InvoiceForm.svelte` — reusable draft editor with bound fields, dynamic line items, tax and balance sections, live totals preview, **Save draft**/**Create draft** and **Save & preview** actions, and validation feedback.
- `src/lib/components/TemplatePicker.svelte` — accessible radio-card picker with mini template previews, descriptions, selected state, and responsive layout.
- `src/lib/components/TemplatePreview.svelte` — lightweight CSS schematic previews for the five template designs.
- `src/lib/components/LanguagePicker.svelte` — accessible radio-card picker for English and Spanish invoice labels and dates.
- `src/lib/components/ThemeToggle.svelte` — accessible two-state sun/moon switch that overrides or restores the system color scheme.
- `src/lib/components/ShowcaseInvoice.svelte` — landing-page image slider with template/language controls, deferred preview image preloading, fixed-aspect previews, and the native zoomable lightbox.
- `src/lib/zoomable.ts` — pointer-anchored zoom/pan controller for the lightbox image: wheel zoom, pinch zoom, double-click/double-tap toggle, drag/keyboard panning, state notifications for toolbar controls, and reset.
- `src/lib/showcase-invoice.ts` — fictional John Doe / Jane Doe sample invoice data used only to generate landing preview images.
- `src/lib/components/InvoiceDocument.svelte` — chooses the invoice template from the saved template ID, with Classic as the safe fallback.
- `src/lib/components/InvoicePreview.svelte` — shared document preview wrapper with the **VOID**/**DRAFT** watermark overlay used by draft and issued previews.
- `src/lib/components/ClassicInvoice.svelte` — navy/gold Classic layout with serif headline, pill status, and balanced two-column summary.
- `src/lib/components/MinimalInvoice.svelte` — monochrome, airy Minimal layout with fine rules and understated typography.
- `src/lib/components/EditorialInvoice.svelte` — magazine-inspired Editorial layout with a large serif masthead, warm paper, and rust accents.
- `src/lib/components/StudioInvoice.svelte` — bold Studio layout with a dark teal color block header, rounded info cards, and mint accents.
- `src/lib/components/LedgerInvoice.svelte` — compact Ledger layout with ruled accounting cells, tabular monospace numbers, and a dark totals row.
- All template components render the same `InvoiceDocumentData` with labels and long dates in the invoice’s stored language, responsive previews, and Letter print styles.
- `src/lib/clients.ts` — shared client form types and length limits.
- `src/lib/components/ClientForm.svelte` — reusable client details form with validation feedback and pending state.
- `src/lib/server/clients.ts` — client form normalization and validation.
- `src/lib/server/auth.ts`, `password.ts`, `email.ts` — sessions, password hashing, and email normalization.
- `src/lib/server/settings.ts` — reads, saves, and checks the singleton business settings row, default invoice template, and default invoice language.
- `src/lib/server/db/` — database schema, connection, and client.
- `drizzle/` — versioned SQL migrations. `0003_due_date_label_default.sql` updates the English due-date default while backing up and restoring `invoice_items` around SQLite’s table rebuild. `0004_invoice_voiding.sql` adds `voided_at` and `void_reason` to `invoices` without rebuilding the table. `0005_invoice_language.sql` adds `language` to `invoices` and `default_invoice_language` to `settings`, both defaulting to `en`.
- `scripts/` — command-line tasks: `seed.ts`, `create-admin.ts`, `backup.ts`, `backups.ts`, `restore.ts`, `backup-utils.ts`, `backup/` (driver configuration, local/S3 drivers, and backup orchestration), `load-env.ts`, `generate-showcase-images.ts`, and `start-server.mjs`.
- `static/showcase/` — generated 2× WebP previews for each template and document language (`860×1113` CSS aspect ratio); `static/showcase/zoom/` holds the 4× on-demand lightbox zoom variants.
- `tests/` — unit and integration tests using Node’s built-in test runner via `tsx`.
- `data/` — local data ignored by Git, including `data/backups/`.
- `reference/HDLC-2026-001.html` — original Spanish invoice kept untouched as a visual and print reference.
- `static/` — public files.
- `vite.config.ts` — SvelteKit and Node adapter configuration.
