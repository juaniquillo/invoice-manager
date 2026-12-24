# Using Invoice Manager

[Docs index](README.md) · [Project README](../README.md)

## Administrator access

The application has a single administrator account. Create it once from the project root:

```sh
npm run admin:create
```

The command prompts for an email and a password of at least 12 characters (the password is hidden while you type) and asks you to confirm it. For local automation, you can also set `ADMIN_EMAIL` and `ADMIN_PASSWORD` when running the command.

Then open <http://localhost:5173/login> and sign in. Routes starting with `/admin` are protected by a session; visiting `/login` while signed in redirects to the admin area.

## Home page

The root route `/` is a public landing page built around a preview slider of the five invoice templates. The slider displays pre-rendered WebP images generated from the actual invoice HTML for English and Spanish, using fictional John Doe / Jane Doe sample data. Because the images share a fixed 860×1113 Letter-like canvas, the preview keeps the same proportions on desktop, mobile, and print. Only the active preview image is requested on initial load; the other nine are preloaded one by one during browser idle time or all at once on first interaction with the template/language controls, so template switching stays instant without paying the full image cost upfront. Regenerate them after changing invoice template styles or the sample content with `npm run showcase:images` (uses the installed Chrome or Edge via `playwright-core`; override with `SHOWCASE_BROWSER_PATH` if needed). The command writes the standard 2× previews to `static/showcase/` and 4× zoom-only variants to `static/showcase/zoom/`; the zoom files are never fetched on initial page load.

Clicking or tapping the preview opens a native modal lightbox using the current template and language image. The base 2× image appears immediately and the 4× zoom variant is preloaded on demand and swapped in without resetting the current zoom or pan. At high zoom levels the 2× image would run out of pixels on HiDPI displays, so the zoom controller caps scaling at the loaded image’s device-pixel limit (up to 400%). Inside the lightbox, zoom with the mouse wheel or pinch, double-click/double-tap, the toolbar buttons, or the `+`/`-` keys; press `0` to reset, drag or use the arrow keys to pan when zoomed, and read the live zoom percentage in the toolbar. Unavailable zoom controls are visibly dimmed and marked disabled. Escape or the Close button dismisses the lightbox and returns focus to the preview.

## Appearance and theme

The application follows the operating system’s light/dark color scheme by default. A compact sun/moon switch in the landing header, login brand panel, and admin sidebar overrides the scheme for the current browser and stores the choice in `localStorage` under `invoice-manager-theme`. Toggling back to the system-matching scheme clears the override. The preference stays in sync across tabs and updates browser UI colors (`color-scheme`, `theme-color`, scrollbars, and native controls).

Only the application chrome and forms change theme. Invoice documents, template thumbnails, draft/issued/void previews, and browser-printed PDFs always keep their light paper styling and colors.

## Admin area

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

The admin shell is a nested layout: it renders the sidebar navigation, indicates the current page with `aria-current="page"`, and stays active across every `/admin/*` route.

Clients are archived rather than permanently deleted, so existing invoices never lose their client record. Archived clients are hidden from the Active view but remain available under Archived and can be restored at any time. New drafts only offer active clients; an existing draft linked to a client that was later archived stays editable and keeps that client selectable.

Drafts stay unnumbered and editable until they are issued. They can be saved and previewed at any time with a clear **DRAFT** (or **BORRADOR**) watermark and live business/client details; the preview is read-only and its PDF export is only marked draft copy. Issued invoices are read-only: their edit route redirects to the locked preview, and server actions refuse to save or delete them. Issued invoices stay available from the invoice list so you can open the preview and download another PDF copy at any time. Voided invoices remain permanently on record with a clear **VOID** (or **ANULADA**) watermark and never release their number back into the sequence. The preview uses a print stylesheet that hides the admin shell and lays the invoice out on a Letter page. Amounts are calculated on the server so the browser preview is never trusted as the source of truth.

## Invoice templates

Five templates are available: **Classic**, **Minimal**, **Editorial**, **Studio**, and **Ledger**. They share the same invoice data and print-to-PDF workflow while changing typography, layout, and color treatment.

- **Classic** — navy and gold with a formal serif headline and balanced details.
- **Minimal** — clean monochrome layout with generous whitespace and fine rules.
- **Editorial** — magazine-style serif typography with a bold headline and warm accents.
- **Studio** — bold modern color header with rounded cards and soft teal accents.
- **Ledger** — compact accounting-style grid with ruled cells and tabular numbers.

New drafts start with the default template from Settings. Both Settings and the draft editor use visual radio cards with miniature previews of each design. Each draft stores its own template, can switch before issue, and locks that choice when issued. Issued previews render the stored template, so changing the default later never alters an existing invoice.

## Invoice languages

Each draft has an invoice language: **English** or **Spanish**. New drafts start with the default chosen in Settings, and both Settings and the draft editor use radio cards for the selection. The language changes only the invoice document’s static labels and long issue date—for example `Invoice` → `Factura`, `Bill to` → `Facturar a`, and `December 21, 2026` → `21 de diciembre de 2026`—as well as the **DRAFT / BORRADOR** and **VOID / ANULADA** watermarks. The admin interface, buttons, notices, and download flow stay in English.

Everything typed into the invoice—line items and descriptions, terms, payment instructions, notes, status label, due-date text, and balance label—is printed exactly as entered; nothing is machine-translated. A draft can switch language until it is issued. Issuing locks the language with the rest of the invoice, and a replacement draft copies the voided invoice’s language. Existing invoices without a stored language default to English.
