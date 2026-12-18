# Gestor de facturas

Aplicación web local para gestionar clientes y facturas. Está construida con **SvelteKit**, **TypeScript**, **SQLite** y el adaptador de Node.

## Requisitos

- Node.js 26 (el repositorio incluye `.nvmrc` en la raíz)
- npm

## Puesta en marcha

```sh
npm install
npm run db:setup
npm run dev
```

Abre <http://localhost:5173> en el navegador.

`db:setup` aplica las migraciones y carga la factura de referencia `HDLC-2026-001`. Ambos pasos son idempotentes: puedes volver a ejecutarlo sin duplicar datos.

## Scripts

| Comando               | Qué hace                                                    |
| --------------------- | ----------------------------------------------------------- |
| `npm run dev`         | Inicia el servidor de desarrollo en el puerto 5173.         |
| `npm run check`       | Revisa tipos de TypeScript y diagnósticos de Svelte.        |
| `npm run lint`        | Comprueba formato con Prettier y reglas de ESLint.          |
| `npm run format`      | Formatea el código del proyecto.                            |
| `npm run build`       | Genera el servidor de producción con `adapter-node`.        |
| `npm run db:generate` | Genera una migración SQL a partir de cambios en el esquema. |
| `npm run db:migrate`  | Aplica las migraciones pendientes a la base de datos.       |
| `npm run db:seed`     | Carga los datos de ejemplo si todavía no existen.           |
| `npm run db:setup`    | Ejecuta `db:migrate` y después `db:seed`.                   |

## Base de datos

- La base local vive en `data/invoices.sqlite` y no se versiona. Puedes cambiar la ruta con la variable de entorno `DATABASE_PATH`.
- `src/lib/server/db/schema.ts` define las tablas con Drizzle ORM.
- `src/lib/server/db/client.ts` abre SQLite, activa WAL, claves foráneas y `busy_timeout`, y crea el cliente de Drizzle.
- `src/lib/server/db/index.ts` expone la conexión que usará la aplicación.
- `drizzle/` contiene las migraciones SQL generadas; se versionan.
- `scripts/seed.ts` carga la configuración inicial, la clienta y la factura `HDLC-2026-001`.

Los importes se guardan en **centavos** (enteros). Las cantidades se guardan en **milésimas de unidad** (`1.5` se almacena como `1500`). Cuando una factura se emite, se copian a la fila los datos del emisor y del cliente como instantáneas JSON para que editar la configuración o al cliente no altere documentos ya emitidos.

## Estructura

- `src/routes/+layout.svelte` — plantilla raíz; importa los estilos globales y el favicon.
- `src/routes/+page.svelte` — página de inicio provisional.
- `src/app.css` — variables de diseño y estilos globales.
- `src/lib/server/db/` — esquema, conexión y cliente de base de datos.
- `drizzle/` — migraciones SQL versionadas.
- `scripts/` — tareas de línea de comandos, como la carga de datos iniciales.
- `data/` — datos locales ignorados por Git.
- `reference/HDLC-2026-001.html` — factura original conservada como referencia visual y de impresión.
- `static/` — archivos públicos.
- `vite.config.ts` — configuración de SvelteKit y del adaptador de Node.
