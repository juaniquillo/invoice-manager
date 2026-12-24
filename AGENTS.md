# AGENTS.md

Invoice Manager is a local-first web application for managing clients and invoices. It is built with SvelteKit, Svelte 5, TypeScript, SQLite (Drizzle ORM), and the Node adapter. It has a single administrator account and keeps all data in a local SQLite file.

This file records repository conventions for coding agents. Feature documentation lives in `docs/`; `README.md` is the quick-start entry point.

## Commands

Use Node.js 26 (see `.nvmrc`) and npm.

```sh
npm run dev              # development server on http://localhost:5173
npm run check            # svelte-kit sync + svelte-check diagnostics
npm run test             # fast unit tests
npm run test:integration # builds, then runs integration tests on temp databases
npm run verify           # check + unit tests + build + integration tests
npm run lint             # Prettier check + ESLint
```

Run `npm run lint` and `npm run verify` before finishing a change.

Backup and restore commands:

```sh
npm run db:backup
npm run db:backups
npm run db:restore -- <source> [--yes]
```

Run `npm run showcase:images` after changing invoice template styles or the showcase sample content.

## Invariants

### Language and invoices

- Keep UI copy, docs, code comments, CLI messages, and seed content in English.
- Invoice translation changes only static document labels and dates. Never translate typed content, terms, notes, status labels, due text, or balance labels.
- There are five invoice templates: Classic, Minimal, Editorial, Studio, and Ledger. Keep behavior and print layout consistent across all of them, with Classic as the fallback.
- Invoice templates, previews, thumbnails, and printed output must keep light paper styling even in dark app mode.
- PDFs are produced with browser print-to-PDF only. Do not add PDF libraries or server-side PDF generation.
- Drafts are editable and unnumbered. Issued invoices are read-only with frozen issuer/client snapshots and permanently used numbers.
- Voiding keeps the invoice, number, snapshots, and line items; it never reuses the number. Replacement drafts copy the voided invoice for editing.
- Calculate and store amounts on the server only: money in integer cents, quantities in thousandths of a unit, tax rates in basis points, with half-up rounding.

### Clients, auth, and settings

- Clients are archived rather than permanently deleted so invoice history stays intact.
- The app has one administrator account. Passwords use Argon2id; sessions store only the token hash.
- The `admin_session` cookie is `HttpOnly`, `SameSite=Lax`, and `Secure` only when the origin is HTTPS.
- Credentials and environment settings never belong in SQLite or browser-exposed code.

### Data safety

- The real database is `data/invoices.sqlite` (or `DATABASE_PATH`). Never reset, seed, restore over, or run destructive commands against real data during automated work or tests.
- Tests must use temporary databases, random ports, temporary directories, and cleanup. Never point tests at real data.
- `reference/HDLC-2026-001.html` is the original reference invoice; leave it untouched.
- Backups contain the admin account, settings, clients, and invoices. Treat backup files as sensitive. Backups are not encrypted.
- The backup system supports local and S3/R2-compatible drivers configured through environment variables (`BACKUP_*`, `S3_*`). Preserve local-only default behavior, checksum verification, upload readback verification, and retention rules. Retention must never remove `pre-restore-*` safety backups.
- Backup and restore CLI scripts load project-root `.env` when present; existing environment variables take precedence. `.env` is ignored by Git.
- Add new environment variables to `.env.example` and document them in the relevant `docs/` page (`docs/backups.md` for backup settings).

### Landing showcase

- Landing preview images are generated from the actual invoice HTML with fictional John Doe / Jane Doe data only; never use personal branding or real client data.
- The showcase route returns 404 unless `SHOWCASE_CAPTURE=1`.
- Standard 2× previews live in `static/showcase/`; 4× zoom variants live in `static/showcase/zoom/` and must load only after the lightbox opens.
- Only the active preview image is requested on initial landing load; keep the deferred idle/interaction preloading behavior and fixed preview aspect ratios.

## Architecture

- `src/routes/` — public landing page, login, admin workspace, and the capture-only showcase route.
- `src/lib/components/` — invoice templates, preview/print components, pickers, theme toggle, client form, and showcase lightbox.
- `src/lib/server/` — auth, sessions, clients, invoices, issuing, voiding, settings, invoice documents, and database setup/schema.
- `src/lib/` — shared invoice types/math, client types, theme, zoom controller, and showcase sample data.
- `scripts/` — CLI tasks. Backup orchestration and drivers live in `scripts/backup/`; SQLite snapshot/checksum helpers are in `scripts/backup-utils.ts`.
- `docs/` — documentation index (`README.md`) and guides: `guide.md`, `backups.md`, `development.md`, and `architecture.md`.
- `drizzle/` — versioned SQL migrations.
- `tests/unit/` and `tests/integration/` — Node test runner suites via `tsx`.
- `static/showcase/` — generated landing and zoom preview images.
- `data/` — local ignored data, including the SQLite database and local backups.

See `docs/` for detailed routes, data rules, and feature documentation.

## Code style

- Formatting comes from `prettier.config.js`: tabs, single quotes, no trailing commas, print width 100. Prefer `npm run format` or Prettier over manual alignment.
- TypeScript is strict and ESLint uses type-checked rules. Avoid type escapes and `any`; keep catches typed via `unknown`.
- Svelte components use Svelte 5 runes (`$props`, `$state`, `$derived`, snippets). Do not introduce legacy `export let` or `$:` patterns.
- Reuse existing helpers and server modules rather than duplicating invoice math, validation, or types.
- Add or update unit/integration tests for behavior changes.
- Update `README.md` or the relevant `docs/` page when behavior, commands, routes, environment variables, or smoke-test steps change.

## Git and releases

- Do not run Git commands or change version-control state (stage, commit, branch, merge, rebase, reset, stash, tag, push, pull, fetch, or clean). The user handles all Git operations.
- When bumping the app version, update `package.json` and the root entries in `package-lock.json` together (for example with `npm version <version> --no-git-tag-version`).
