# Invoices

## Aplicación web (en construcción)

La aplicación vive en [`app/`](app/) y usa **SvelteKit + TypeScript + SQLite**, con el adaptador de Node.

```sh
cd app
npm install
npm run dev
```

Abre <http://localhost:5173>. Consulta [`app/README.md`](app/README.md) para los comandos de verificación y compilación.

El archivo `HDLC-2026-001.html` se conserva sin cambios como referencia visual y de impresión.

## `HDLC-2026-001.html`

A single-file invoice editor. No build, no dependencies, no server.

### How to use

1. Open `HDLC-2026-001.html` in Chrome or Edge.
2. Click any text to edit it. Edits are saved in this browser's `localStorage`.
3. Fill the issuer, client, tax ID and date placeholders.
4. Click **Imprimir / Guardar PDF**.
5. Choose **Save as PDF**, Letter, default margins. Background graphics can stay on; the invoice is still readable without them.
6. **Restablecer** clears the saved edits in that browser and restores the template.

The bank details are intentionally **not** printed. Send them separately, or add them under **Pago** if you prefer.

### Assumptions in this draft

- Deposit invoice for **USD 2,000.00** against the Phase A fixed fee of **USD 4,000.00** (80 hours × USD 50.00/hour).
- Balance: **USD 2,000.00** on acceptance.
- Migration included in the Phase A description, subject to no major hosting complications.
- Stabilization: **USD 500.00**, separate, before the 30-day window.
- Phase B: on hold, not included.
- IVU: **not included**. Confirm the tax treatment before sending.
- Invoice number `HDLC-2026-001`, date 9 December 2026, due on receipt.

### If you need a different invoice

- **Full USD 4,000:** duplicate the HTML, change the line price/amount, the total, the status badge, the balance and the terms.
- **Add IVU:** add the rate and amount to the totals, then update the total.
- **New invoice:** duplicate the file and change the number, date, amounts and footer reference.

### Files

- `HDLC-2026-001.html` — the editable invoice.
- `HDLC-2026-001-preview.pdf` — one-page layout preview with placeholders. Regenerate it after filling the fields.

This is a first step toward a small invoice app: one file per invoice, browser-side editing, print to PDF. A multi-invoice manager can come later.
