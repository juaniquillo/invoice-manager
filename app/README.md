# Gestor de facturas — aplicación

Aplicación web local construida con **SvelteKit**, **TypeScript** y el adaptador de Node. La base de datos SQLite se incorporará en el próximo paso.

## Requisitos

- Node.js 26 (el repositorio incluye `.nvmrc` en la raíz)
- npm

## Desarrollo

```sh
cd app
npm install
npm run dev
```

Abre <http://localhost:5173> en el navegador.

## Comprobaciones

```sh
npm run check   # tipos de TypeScript y Svelte
npm run lint    # Prettier y ESLint
npm run build   # servidor de producción con adapter-node
```

## Estructura inicial

- `src/routes/+layout.svelte` — plantilla raíz; importa los estilos globales y el favicon.
- `src/routes/+page.svelte` — página de inicio provisional.
- `src/app.css` — variables de diseño y estilos globales.
- `src/app.html` — documento HTML base.
- `static/` — archivos públicos.
- `vite.config.ts` — configuración de SvelteKit y del adaptador de Node.
