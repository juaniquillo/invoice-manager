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

`db:setup` applies the migrations and loads the reference invoice `HDLC-2026-001`. Both steps are idempotent: you can run the command again without duplicating data.

### Administrator access

The application has a single administrator account. Create it once from the project root:

```sh
npm run admin:create
```

The command prompts for an email and a password of at least 12 characters (the password is hidden while you type) and asks you to confirm it. For local automation, you can also set `ADMIN_EMAIL` and `ADMIN_PASSWORD` when running the command.

Then open <http://localhost:5173/login> and sign in. Routes starting with `/admin` are protected by a session; visiting `/login` while signed in redirects to the admin area.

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
- `scripts/seed.ts` loads the initial settings, the sample client, and invoice `HDLC-2026-001`.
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
- `src/routes/admin/` — provisional protected area; for now it confirms the session and allows signing out.
- `src/hooks.server.ts` — route protection and loading the session into `event.locals`.
- `src/app.css` — design tokens and global styles.
- `src/lib/server/auth.ts`, `password.ts`, `email.ts` — sessions, password hashing, and email normalization.
- `src/lib/server/db/` — database schema, connection, and client.
- `drizzle/` — versioned SQL migrations.
- `scripts/` — command-line tasks, such as initial data loading and administrator creation.
- `data/` — local data ignored by Git.
- `reference/HDLC-2026-001.html` — original Spanish invoice kept untouched as a visual and print reference.
- `static/` — public files.
- `vite.config.ts` — SvelteKit and Node adapter configuration.
