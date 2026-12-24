# Invoice Manager

[![CI](https://github.com/juaniquillo/invoice-manager/actions/workflows/ci.yml/badge.svg)](https://github.com/juaniquillo/invoice-manager/actions/workflows/ci.yml)

A local-first web application for managing clients and invoices. Built with **SvelteKit**, **TypeScript**, **SQLite**, and the Node adapter.

## Quick start

Requires Node.js 26 (see `.nvmrc`) and npm.

```sh
npm install
npm run db:setup
npm run admin:create
npm run dev
```

Open <http://localhost:5173> in your browser.

`db:setup` applies migrations and loads the initial settings plus the legacy sample invoice `HDLC-2026-001`; both steps are idempotent. `admin:create` creates the single administrator account and prompts for an email and a password of at least 12 characters. New invoice numbers use the default prefix `JQ` (for example `JQ-2026-001`).

## What it does

- Manage clients with active/archived history and searchable invoice lists.
- Create drafts, issue numbered invoices with frozen snapshots, void them without reusing numbers, and create replacement drafts.
- Choose from five invoice templates and English or Spanish document labels.
- Preview invoices and save them as PDFs through the browser’s print dialog.
- Keep data in a local SQLite file, switch the app between light, dark, and system themes, and back up locally or to S3/R2-compatible storage.

## Essential commands

| Command                | What it does                                                        |
| ---------------------- | ------------------------------------------------------------------- |
| `npm run dev`          | Starts the development server on port 5173.                         |
| `npm run db:setup`     | Applies migrations and loads the initial sample data.               |
| `npm run admin:create` | Creates the single administrator account.                           |
| `npm run db:backup`    | Creates verified backups for the configured drivers (local, S3/R2). |
| `npm run lint`         | Checks formatting with Prettier and runs ESLint.                    |
| `npm run verify`       | Runs checks, unit tests, production build, and integration tests.   |

## Documentation

Browse the [documentation index](docs/README.md):

- [Using Invoice Manager](docs/guide.md) — admin area, invoice workflow, templates, languages, theme, and landing page.
- [Backups and restore](docs/backups.md) — drivers, configuration, retention, restore, and moving to another computer.
- [Development](docs/development.md) — full scripts table, tests, CI, smoke checklist, and local/LAN production.
- [Architecture](docs/architecture.md) — database rules, authentication, and project structure.

## License

Released under the [MIT License](LICENSE). Copyright (c) 2026 Juaniquillo.
