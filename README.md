# Invoice Manager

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

### Admin area

- `/admin` — overview with active client, issued invoice, and draft invoice counts, plus the current state of the business profile.
- `/admin/clients` — searchable client list with Active, Archived, and All filters. Clients can be created, edited, archived, and restored. Archiving hides a client from the active list without breaking invoice history.
- `/admin/clients/new` and `/admin/clients/[id]/edit` — client details form with server-side validation, inline errors, and progressive enhancement.
- `/admin/settings` — issuer details (business name, address, contact line, tax ID line, footer name) and the invoice number prefix (defaults to `JQ`). Settings apply to new invoices; already-issued invoices keep their frozen snapshots and numbers.

The admin shell is a nested layout: it renders the sidebar navigation, indicates the current page with `aria-current="page"`, and stays active across every `/admin/*` route.

Clients are archived rather than permanently deleted, so existing invoices never lose their client record. Archived clients are hidden from the Active view but remain available under Archived and can be restored at any time.

## Scripts

| Command                | What it does                                                 |
| ---------------------- | ------------------------------------------------------------ |
| `npm run dev`          | Starts the development server on port 5173.                  |
| `npm run check`        | Runs TypeScript and Svelte diagnostics.                      |
| `npm run lint`         | Checks formatting with Prettier and runs ESLint.             |
| `npm run format`       | Formats the project files.                                   |
| `npm run build`        | Builds the production server with `adapter-node`.            |
| `npm run db:generate`  | Generates a SQL migration from schema changes.               |
| `npm run db:migrate`   | Applies pending migrations to the database.                  |
| `npm run db:seed`      | Loads the sample data if it is not already present.          |
| `npm run db:setup`     | Runs `db:migrate` followed by `db:seed`.                     |
| `npm run admin:create` | Creates the single administrator account (email + password). |

## Database

- The local database lives at `data/invoices.sqlite` and is not versioned. Override its location with the `DATABASE_PATH` environment variable.
- `src/lib/server/db/schema.ts` defines the tables with Drizzle ORM.
- `src/lib/server/db/client.ts` opens SQLite, enables WAL, foreign keys, and `busy_timeout`, and creates the Drizzle client.
- `src/lib/server/db/index.ts` exposes the connection used by the application.
- `drizzle/` contains the generated SQL migrations; these are versioned.
- `scripts/seed.ts` loads the initial settings (invoice prefix `JQ`), the sample client, and legacy invoice `HDLC-2026-001`.
- `scripts/create-admin.ts` creates the administrator account.
- `admin_users` stores the email and Argon2id hash of the password; `sessions` stores only the SHA-256 hash of the session token, its expiry, and the associated administrator.

Amounts are stored in **cents** (integers). Quantities are stored in **thousandths of a unit** (`1.5` is stored as `1500`). When an invoice is issued, the issuer and client details are copied onto the row as JSON snapshots so editing settings or a client later does not alter documents that have already been issued.

## Authentication

- Passwords are protected with **Argon2id**. Only the hash is stored in SQLite.
- Signing in generates a random 32-byte token. The `admin_session` cookie carries the token; the database keeps only its SHA-256 hash. Sessions expire after 30 days.
- The cookie is `HttpOnly` and `SameSite=Lax`. SvelteKit adds `Secure` automatically in production, except over `http://localhost`.
- `src/hooks.server.ts` validates the cookie on each request, populates `event.locals.admin` and `event.locals.session`, redirects to `/login` when `/admin` is accessed without a session, and clears invalid cookies.
- The **Sign out** button deletes the session from the database and clears the cookie.

## Project structure

- `src/routes/+layout.svelte` — root layout; imports the global styles and favicon.
- `src/routes/+page.svelte` — provisional landing page.
- `src/routes/login/` — sign-in form and its server action.
- `src/routes/admin/+layout.server.ts` and `+layout.svelte` — protected admin shell, sidebar navigation, and sign-out form.
- `src/routes/admin/+page.server.ts` and `+page.svelte` — overview with live counts and business profile status.
- `src/routes/admin/clients/` — client list/search, new client, and edit/archive/restore routes.
- `src/routes/admin/settings/` — business settings form, validation, and upsert action.
- `src/hooks.server.ts` — route protection and loading the session into `event.locals`.
- `src/app.css` — design tokens and global styles.
- `src/lib/clients.ts` — shared client form types and length limits.
- `src/lib/components/ClientForm.svelte` — reusable client details form with validation feedback and pending state.
- `src/lib/server/clients.ts` — client form normalization and validation.
- `src/lib/server/auth.ts`, `password.ts`, `email.ts` — sessions, password hashing, and email normalization.
- `src/lib/server/settings.ts` — reads, saves, and checks the singleton business settings row.
- `src/lib/server/db/` — database schema, connection, and client.
- `drizzle/` — versioned SQL migrations.
- `scripts/` — command-line tasks, such as initial data loading and administrator creation.
- `data/` — local data ignored by Git.
- `reference/HDLC-2026-001.html` — original Spanish invoice kept untouched as a visual and print reference.
- `static/` — public files.
- `vite.config.ts` — SvelteKit and Node adapter configuration.
