# Invoice Manager

[![CI](https://github.com/juaniquillo/invoice-manager/actions/workflows/ci.yml/badge.svg)](https://github.com/juaniquillo/invoice-manager/actions/workflows/ci.yml)

A local web application for managing clients and invoices. Built with **SvelteKit**, **TypeScript**, **SQLite**, and the Node adapter.

## Requirements

- Node.js 26 (the repository includes `.nvmrc` at the root)
- npm

## Getting started

```sh
npm install
npm run db:setup
npm run dev
```

Open <http://localhost:5173> in your browser.

`db:setup` applies the migrations and loads the initial settings plus the legacy sample invoice `HDLC-2026-001`. Both steps are idempotent: you can run the command again without duplicating data. New invoice numbers use the default prefix `JQ` (for example `JQ-2026-001`); `HDLC-2026-001` is kept as the one historical sample from the original page.

### Administrator access

The application has a single administrator account. Create it once from the project root:

```sh
npm run admin:create
```

The command prompts for an email and a password of at least 12 characters (the password is hidden while you type) and asks you to confirm it. For local automation, you can also set `ADMIN_EMAIL` and `ADMIN_PASSWORD` when running the command.

Then open <http://localhost:5173/login> and sign in. Routes starting with `/admin` are protected by a session; visiting `/login` while signed in redirects to the admin area.

### Home page

The root route `/` is a public landing page built around a preview slider of the five invoice templates. The slider displays pre-rendered WebP images generated from the actual invoice HTML for English and Spanish, using fictional John Doe / Jane Doe sample data. Because the images share a fixed 860×1113 Letter-like canvas, the preview keeps the same proportions on desktop, mobile, and print. Only the active preview image is requested on initial load; the other nine are preloaded one by one during browser idle time or all at once on first interaction with the template/language controls, so template switching stays instant without paying the full image cost upfront. Regenerate them after changing invoice template styles or the sample content with `npm run showcase:images` (uses the installed Chrome or Edge via `playwright-core`; override with `SHOWCASE_BROWSER_PATH` if needed). The command writes the standard 2× previews to `static/showcase/` and 4× zoom-only variants to `static/showcase/zoom/`; the zoom files are never fetched on initial page load.

Clicking or tapping the preview opens a native modal lightbox using the current template and language image. The base 2× image appears immediately and the 4× zoom variant is preloaded on demand and swapped in without resetting the current zoom or pan. At high zoom levels the 2× image would run out of pixels on HiDPI displays, so the zoom controller caps scaling at the loaded image’s device-pixel limit (up to 400%). Inside the lightbox, zoom with the mouse wheel or pinch, double-click/double-tap, the toolbar buttons, or the `+`/`-` keys; press `0` to reset, drag or use the arrow keys to pan when zoomed, and read the live zoom percentage in the toolbar. Unavailable zoom controls are visibly dimmed and marked disabled. Escape or the Close button dismisses the lightbox and returns focus to the preview.

### Appearance and theme

The application follows the operating system’s light/dark color scheme by default. A compact sun/moon switch in the landing header, login brand panel, and admin sidebar overrides the scheme for the current browser and stores the choice in `localStorage` under `invoice-manager-theme`. Toggling back to the system-matching scheme clears the override. The preference stays in sync across tabs and updates browser UI colors (`color-scheme`, `theme-color`, scrollbars, and native controls).

Only the application chrome and forms change theme. Invoice documents, template thumbnails, draft/issued/void previews, and browser-printed PDFs always keep their light paper styling and colors.

### Admin area

- `/admin` — overview with active client, issued invoice, draft invoice, and voided invoice counts, links to clients and invoices, plus the current state of the business profile.
- `/admin/invoices` — searchable invoice list with All, Drafts, Issued, and Voided filters. Search matches invoice number, client name, company, and status label while keeping the active status tab. Drafts show their current total and link to the editor; issued and voided invoices link to their locked preview and download page.
- `/admin/invoices/new` and `/admin/invoices/[id]/edit` — draft editor with active client selection, a visual invoice template picker with preview cards, an English/Spanish invoice language picker, multiple line items, tax (IVU) treatment, an optional balance reminder, terms, payment instructions, and notes. The totals preview updates as you type; the server recalculates and stores every amount in cents. Drafts can switch templates and languages and be permanently deleted from the edit page until they are issued. **Save draft** / **Create draft** stays in the editor; **Save & preview** validates and saves the draft, then opens its read-only preview. Both pages include a **Back to invoices** link in the header and a **Cancel** link beside the save buttons.
- `/admin/invoices/[id]/preview` — read-only full-page preview of a saved draft, rendered with the draft’s template and language and stamped with a **DRAFT** (or **BORRADOR**) watermark. It uses the draft’s current settings and client details, shows the draft as unnumbered, links to **Edit draft** and **Back to invoices**, and includes a **Download draft PDF** button that opens the browser print dialog with the draft watermark included. Issued drafts redirect to the locked invoice preview.
- **Issuing a draft:** the edit page includes an **Issue invoice** card with a permanent-action warning. **Review and issue invoice…** expands a confirmation panel explaining that issuing assigns the next `{prefix}-{YYYY}-{NNN}` number, freezes totals and snapshots, and locks the draft against editing, saving, deleting, and re-issuing. The server action also requires the confirmation value. After issuing, issuing cannot be undone; the only correction path is voiding and creating a replacement draft.
- `/admin/invoices/[id]` — read-only preview for an issued or voided invoice, rendered with that invoice’s stored template and language. **Download PDF** (or **Download voided copy**) opens the browser print dialog, where saving as PDF keeps the original layout without adding another PDF library to the app. The page renders the frozen issuer/client snapshots and stored line items, so later settings, client, or default-template edits never change an issued copy.
- **Voiding and replacement:** an issued preview includes a **Void this invoice** card with an optional reason. Voiding keeps the number, saved details, snapshots, and line items permanently but marks the invoice not valid for payment, excludes it from issued counts, adds it to the Voided filter, and stamps the preview/PDF with a prominent **VOID** watermark (**ANULADA** on Spanish invoices). **Create replacement draft** copies the voided invoice into a new unnumbered, editable draft; the original remains voided and its number stays used. The replacement receives the next available number when issued and keeps the original invoice’s language.
- `/admin/clients` — searchable client list with Active, Archived, and All filters. Clients can be created, edited, archived, and restored. Archiving hides a client from the active list without breaking invoice history.
- `/admin/clients/new` and `/admin/clients/[id]/edit` — client details form with server-side validation, inline errors, and progressive enhancement.
- `/admin/settings` — issuer details (business name, address, contact line, tax ID line, footer name), the invoice number prefix (defaults to `JQ`), the default invoice template (defaults to `Classic`), and the default invoice language (defaults to `English`). Settings apply to new drafts; drafts can override the template and language, and already-issued invoices keep their frozen snapshots, numbers, templates, and language.

### Invoice templates

Five templates are available: **Classic**, **Minimal**, **Editorial**, **Studio**, and **Ledger**. They share the same invoice data and print-to-PDF workflow while changing typography, layout, and color treatment.

- **Classic** — navy and gold with a formal serif headline and balanced details.
- **Minimal** — clean monochrome layout with generous whitespace and fine rules.
- **Editorial** — magazine-style serif typography with a bold headline and warm accents.
- **Studio** — bold modern color header with rounded cards and soft teal accents.
- **Ledger** — compact accounting-style grid with ruled cells and tabular numbers.

New drafts start with the default template from Settings. Both Settings and the draft editor use visual radio cards with miniature previews of each design. Each draft stores its own template, can switch before issue, and locks that choice when issued. Issued previews render the stored template, so changing the default later never alters an existing invoice.

### Invoice languages

Each draft has an invoice language: **English** or **Spanish**. New drafts start with the default chosen in Settings, and both Settings and the draft editor use radio cards for the selection. The language changes only the invoice document’s static labels and long issue date—for example `Invoice` → `Factura`, `Bill to` → `Facturar a`, and `December 21, 2026` → `21 de diciembre de 2026`—as well as the **DRAFT / BORRADOR** and **VOID / ANULADA** watermarks. The admin interface, buttons, notices, and download flow stay in English.

Everything typed into the invoice—line items and descriptions, terms, payment instructions, notes, status label, due-date text, and balance label—is printed exactly as entered; nothing is machine-translated. A draft can switch language until it is issued. Issuing locks the language with the rest of the invoice, and a replacement draft copies the voided invoice’s language. Existing invoices without a stored language default to English.

The admin shell is a nested layout: it renders the sidebar navigation, indicates the current page with `aria-current="page"`, and stays active across every `/admin/*` route.

Clients are archived rather than permanently deleted, so existing invoices never lose their client record. Archived clients are hidden from the Active view but remain available under Archived and can be restored at any time. New drafts only offer active clients; an existing draft linked to a client that was later archived stays editable and keeps that client selectable.

Drafts stay unnumbered and editable until they are issued. They can be saved and previewed at any time with a clear **DRAFT** (or **BORRADOR**) watermark and live business/client details; the preview is read-only and its PDF export is only marked draft copy. Issued invoices are read-only: their edit route redirects to the locked preview, and server actions refuse to save or delete them. Issued invoices stay available from the invoice list so you can open the preview and download another PDF copy at any time. Voided invoices remain permanently on record with a clear **VOID** (or **ANULADA**) watermark and never release their number back into the sequence. The preview uses a print stylesheet that hides the admin shell and lays the invoice out on a Letter page. Amounts are calculated on the server so the browser preview is never trusted as the source of truth.

## Scripts

| Command                    | What it does                                                                 |
| -------------------------- | ---------------------------------------------------------------------------- |
| `npm run dev`              | Starts the development server on port 5173.                                  |
| `npm run dev:lan`          | Starts the dev server on all interfaces for quick phone testing.             |
| `npm run build`            | Builds the production server with `adapter-node`.                            |
| `npm run start`            | Runs the production build on `127.0.0.1:3000`.                               |
| `npm run start:lan`        | Runs the production build on the LAN with automatic `ORIGIN` setup.          |
| `npm run preview`          | Previews the Vite build.                                                     |
| `npm run check`            | Runs TypeScript and Svelte diagnostics.                                      |
| `npm run test`             | Runs fast unit tests using Node’s test runner through `tsx`.                 |
| `npm run test:integration` | Builds, then runs temporary-database HTTP, auth, backup, and restore tests.  |
| `npm run verify`           | Runs `check`, unit tests, build, and integration tests.                      |
| `npm run lint`             | Checks formatting with Prettier and runs ESLint.                             |
| `npm run format`           | Formats the project files.                                                   |
| `npm run db:generate`      | Generates a SQL migration from schema changes.                               |
| `npm run db:migrate`       | Applies pending migrations to the database.                                  |
| `npm run db:seed`          | Loads the sample data if it is not already present.                          |
| `npm run db:setup`         | Runs `db:migrate` followed by `db:seed`.                                     |
| `npm run db:backup`        | Creates verified backups for the configured drivers (local, S3/R2).          |
| `npm run db:backups`       | Lists backups for the configured drivers with ready-to-use restore refs.     |
| `npm run db:restore`       | Restores a local or S3 backup after validation and a safety backup.          |
| `npm run showcase:images`  | Rebuilds and regenerates the 2× landing and 4× zoom template preview images. |
| `npm run admin:create`     | Creates the single administrator account (email + password).                 |

## Local tests

The test suite uses Node’s built-in test runner through the existing `tsx` dependency; no browser-test dependency is required.

```sh
npm run test              # fast unit tests, no server or database
npm run test:integration  # builds, then runs HTTP/auth/issuer/backup tests on temp databases
npm run verify            # check + unit tests + build + integration tests
```

Test coverage lives in:

- `tests/unit/invoices.test.ts` — quantities, prices, tax, rounding, dates in English and Spanish, numbering, templates, languages, and document labels.
- `tests/unit/backup-utils.test.ts` — backup filenames, directories, WAL-safe copies, and sidecar cleanup.
- `tests/unit/backup-system.test.ts` — backup driver configuration, S3/R2 defaults, checksum sidecars, backup name ordering, and retention selection.
- `tests/integration/workflows.test.ts` — client management, draft editor validation/calculations/templates, save-and-preview validation/watermark/live-details/access rules, issuing confirmation and profile gate, numbering, snapshots, concurrency, lock enforcement, voiding, replacement drafts, the VOID watermark, list filters, dashboard counts, and English/Spanish invoice translation including language locking and replacement-draft copy.
- `tests/integration/auth-server.test.ts` — public landing page render and preview controls, local production login/logout, HTTP vs HTTPS cookie flags, launcher validation, and LAN mode.
- `tests/integration/backup-restore.test.ts` — backup/restore roundtrip, safety backups, WAL/SHM cleanup, confirmation prompt, and invalid-backup rejection.
- `tests/integration/backup-drivers.test.ts` — local checksums and retention, legacy sidecar-less restore, fake S3 upload verification/listing/restore, tamper rejection, and missing-config errors.

All integration tests use temporary databases, random ports, cleaned-up temporary folders, and an in-process fake S3 server; the real `data/invoices.sqlite` is never modified.

### Continuous integration

`.github/workflows/ci.yml` runs on every push and pull request using Ubuntu and the Node.js version from `.nvmrc`. It installs dependencies with `npm ci`, runs `npm run lint`, then runs `npm run verify` (checks, unit tests, production build, and integration tests). Superseded runs on the same ref are cancelled automatically.

### Manual smoke checklist

Run through these before relying on a new build:

1. `npm run verify` passes.
2. `npm run dev` → open `/` without signing in → confirm the network panel requests only `classic-en.webp` initially, then the remaining previews after idle or after the first template/language control interaction → switch templates and languages in the sample preview → confirm images use fictional John Doe data, labels/dates translate, and the preview keeps fixed proportions on mobile → click/tap the preview to open the lightbox → confirm the zoom variant loads only after opening and textures stay sharp when zoomed in on a HiDPI display → test wheel/pinch, double-click/double-tap zoom, drag pan, zoom buttons, `+`/`-`/`0` keys, arrow-key panning, the announced zoom percentage, disabled button states, Reset, Close, and Escape → toggle light/dark theme from the header and confirm previews stay on light paper → Open workspace → sign in → Settings → Clients → create, search, edit, archive, and restore a client → Invoices → search by number, client, company, or status label and confirm the active status tab and Clear links keep their filters → confirm the header and footer GitHub source links open the repository in a new tab.
3. After changing invoice template styles, run `npm run showcase:images` and confirm the updated standard and zoom images render correctly in light/dark mode.
4. Settings → choose a default template from the preview cards → save.
5. Settings → choose Spanish as the default invoice language → save → New invoice → confirm the draft starts in Spanish and its language card matches the default.
6. New invoice → select a client → switch templates and languages → add two line items with decimals → add IVU → use **Save & preview** → verify the saved values, **DRAFT** or **BORRADOR** watermark, live business/client details, and **Edit draft** link → return to the editor.
7. In a saved draft editor, change values and use **Save & preview** again; verify the preview shows the saved changes and that invalid fields block previewing. Check **Download draft PDF** keeps the draft watermark.
8. Issue the draft → confirm the warning panel and Cancel first → confirm issuing → verify its number, template, language, frozen details, and lock → Download PDF and confirm the page layout.
9. Check all five templates in the issued preview in English and Spanish and confirm each PDF prints on one page for a short invoice.
10. Repeat the draft editor and draft/issued previews on a narrow/mobile viewport; confirm there is no horizontal page overflow.
11. On a trusted network: `npm run build && npm run start:lan` → open the printed URL on your phone → log in and open an issued invoice.
12. On a temporary/copy database, void an issued test invoice with a reason → confirm the **VOID** or **ANULADA** watermark in preview and PDF → create a replacement draft → verify the original remains voided, the replacement keeps the language, and the replacement gets the next number.
13. Backup drill: `npm run db:backups` and `npm run db:backup` → confirm the `.sqlite` and `.sha256` files exist → optionally configure `BACKUP_DRIVERS=local,s3` against a test bucket, confirm upload verification, then restore both local and remote backups only against a temporary or copied database.
14. Confirm an issued invoice refuses edit, save, re-issue, and delete.

## Local production and phone access

Build once, then run the production server:

```sh
npm run build
npm run start
```

`npm run start` binds to `127.0.0.1:3000` and uses `ORIGIN=http://localhost:3000`.

For phone or LAN access on a trusted network:

```sh
npm run start:lan
```

This binds `0.0.0.0`, detects the preferred private LAN IPv4 address (preferring Wi-Fi/Ethernet over virtual adapters), sets `ORIGIN=http://<lan-ip>:3000`, and prints the local and network URLs to open on your phone.

Override defaults when needed:

```sh
npm run start:lan -- --port 3100
npm run start:lan -- --origin http://192.168.0.12:3100
```

Flags take precedence over `HOST`, `PORT`, and `ORIGIN` environment variables. The production server requires `build/`, so run `npm run build` after code changes. Stop it with `Ctrl+C`.

- The server is served over plain HTTP in LAN mode. Use it only on a trusted private network; do not expose it to the internet without HTTPS and access controls.
- If Windows Firewall blocks the phone, allow Node.js on **Private** networks and make sure the Wi-Fi profile is not set to Public.
- To start LAN mode automatically at Windows sign-in, create a **Task Scheduler** task with:
  - Program: `node`
  - Arguments: `scripts/start-server.mjs --lan`
  - Start in: your project folder
  - Run only when the user is logged on

## Backups and restore

Backups use SQLite’s online backup API, so WAL-mode writes are captured safely, and each snapshot is checked with `PRAGMA integrity_check`. Every snapshot also gets a SHA-256 checksum sidecar (`<name>.sqlite.sha256`) and is stored in each configured driver. The default local driver writes `invoices-YYYYMMDD-HHMMSS.sqlite` beside the database in `data/backups/`.

Create a backup at any time (the server can stay running):

```sh
npm run db:backup
```

List available backups and the exact refs accepted by restore:

```sh
npm run db:backups
```

### Backup drivers and configuration

Copy `.env.example` to `.env` to configure the drivers. The backup CLI scripts load `.env` from the project root when present; variables already set in your shell or scheduler take precedence. `.env` is ignored by Git, and credentials stay in the environment—never in SQLite or the browser.

```sh
# Local only (default)
BACKUP_DRIVERS=local
BACKUP_KEEP=30

# Local copy plus Cloudflare R2 / S3-compatible offsite copy
BACKUP_DRIVERS=local,s3
BACKUP_KEEP=30
S3_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com
S3_REGION=auto
S3_BUCKET=invoice-manager-backups
S3_ACCESS_KEY_ID=...
S3_SECRET_ACCESS_KEY=...
S3_PREFIX=invoice-manager/
```

| Variable                                                | Purpose                                                                                      |
| ------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `BACKUP_DRIVERS`                                        | Comma-separated targets: `local`, `s3`. Defaults to `local`.                                 |
| `BACKUP_DIR`                                            | Local destination; defaults to `data/backups` beside the database.                           |
| `BACKUP_KEEP`                                           | Number of recent `invoices-*` backups kept per driver; `0` keeps all. Defaults to `30`.      |
| `S3_ENDPOINT`                                           | Custom S3 API endpoint such as R2 or MinIO. Omit for AWS S3 virtual-hosted endpoints.        |
| `S3_REGION`                                             | `auto` for R2 (default when `S3_ENDPOINT` is set); required for AWS when no endpoint is set. |
| `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | Required when `s3` is enabled.                                                               |
| `S3_SESSION_TOKEN`                                      | Optional temporary-credential token.                                                         |
| `S3_PREFIX`                                             | Key prefix inside the bucket; defaults to `invoice-manager/`.                                |
| `S3_FORCE_PATH_STYLE`                                   | Defaults to `true` when `S3_ENDPOINT` is set, `false` otherwise.                             |

The bucket must already exist. Use an API token or IAM user limited to object list/read/write/delete on the chosen bucket and prefix. R2 API tokens need object read and write access. Use HTTPS endpoints.

On each run:

- One snapshot is created and stored to every configured driver. A failure in one driver is reported and makes the command exit non-zero without hiding successful backups from other drivers.
- The local driver re-reads the written file and verifies its size and SHA-256.
- The S3 driver uploads both `<name>.sqlite` and `<name>.sqlite.sha256`, checks the remote size with `HEAD`, then downloads and re-hashes the objects. Failed upload verification removes the unverified remote objects.
- After a verified store, each driver prunes old `invoices-*` backups beyond `BACKUP_KEEP`. `pre-restore-*` safety backups are never pruned automatically. Prune failures are reported as warnings while the successful backup remains valid.

### Restore

```sh
npm run db:restore -- local:invoices-20261221-153045.sqlite
npm run db:restore -- s3:invoice-manager/invoices-20261221-153045.sqlite
npm run db:restore -- data/backups/invoices-20261221-153045.sqlite
```

Use the refs printed by `npm run db:backups`. A remote backup is downloaded to a temporary folder and removed afterward.

- **Stop the server first** before restoring.
- SHA-256 is verified before the SQLite checks. Local backups from older versions without a `.sha256` sidecar remain restorable; all S3 backups require the checksum sidecar.
- The script validates the backup file with `integrity_check`, `foreign_key_check`, and required-table checks.
- It asks for confirmation; add `--yes` for non-interactive use.
- Before replacing the current database, it creates a `pre-restore-YYYYMMDD-HHMMSS.sqlite` safety backup (with its own checksum sidecar).
- After copying the backup into place, it removes stale `-wal` / `-shm` files and verifies the restored database.
- Backups are not encrypted. Protect local backup folders and buckets, and restrict access to environment variables containing credentials.

Automatic scheduling is not built in. Run `npm run db:backup` from Windows Task Scheduler, cron, or another scheduler if you want regular backups; set the environment variables in that scheduler’s environment or in the project `.env`.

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

## License

Released under the [MIT License](LICENSE). You may use, modify, distribute, and sell the software, provided the copyright notice and permission notice are included. The software is provided “as is,” without warranty of any kind.

Copyright (c) 2026 Juaniquillo.

## Authentication

- Passwords are protected with **Argon2id**. Only the hash is stored in SQLite.
- Signing in generates a random 32-byte token. The `admin_session` cookie carries the token; the database keeps only its SHA-256 hash. Sessions expire after 30 days.
- The cookie is `HttpOnly` and `SameSite=Lax`. `Secure` is set only when the request origin uses HTTPS, so LAN access over plain HTTP still keeps a login session while HTTPS deployments use Secure cookies.
- `src/hooks.server.ts` validates the cookie on each request, populates `event.locals.admin` and `event.locals.session`, redirects to `/login` when `/admin` is accessed without a session, and clears invalid cookies.
- The **Sign out** button deletes the session from the database and clears the cookie.

## Project structure

- `.github/workflows/ci.yml` — GitHub Actions workflow that lints and runs the full verification suite on pushes and pull requests.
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
