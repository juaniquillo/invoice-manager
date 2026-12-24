# Development

[Docs index](README.md) · [Project README](../README.md)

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

## Continuous integration

`.github/workflows/ci.yml` runs on every push and pull request using Ubuntu and the Node.js version from `.nvmrc`. It installs dependencies with `npm ci`, runs `npm run lint`, then runs `npm run verify` (checks, unit tests, production build, and integration tests). Superseded runs on the same ref are cancelled automatically.

## Manual smoke checklist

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
