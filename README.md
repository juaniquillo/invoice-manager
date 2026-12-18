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

### Acceso de administrador

La aplicación tiene una sola cuenta de administrador. Créala una vez desde la raíz del proyecto:

```sh
npm run admin:create
```

El comando pide el correo y una contraseña de al menos 12 caracteres (no se muestra al escribirla) y la confirma. Para automatizar la creación en un entorno local también puedes definir `ADMIN_EMAIL` y `ADMIN_PASSWORD` al ejecutar el comando.

Después abre <http://localhost:5173/login> e inicia sesión. Las rutas que empiezan por `/admin` están protegidas por sesión; visitar `/login` con una sesión activa redirige al panel.

## Scripts

| Comando                | Qué hace                                                     |
| ---------------------- | ------------------------------------------------------------ |
| `npm run dev`          | Inicia el servidor de desarrollo en el puerto 5173.          |
| `npm run check`        | Revisa tipos de TypeScript y diagnósticos de Svelte.         |
| `npm run lint`         | Comprueba formato con Prettier y reglas de ESLint.           |
| `npm run format`       | Formatea el código del proyecto.                             |
| `npm run build`        | Genera el servidor de producción con `adapter-node`.         |
| `npm run db:generate`  | Genera una migración SQL a partir de cambios en el esquema.  |
| `npm run db:migrate`   | Aplica las migraciones pendientes a la base de datos.        |
| `npm run db:seed`      | Carga los datos de ejemplo si todavía no existen.            |
| `npm run db:setup`     | Ejecuta `db:migrate` y después `db:seed`.                    |
| `npm run admin:create` | Crea la única cuenta de administrador (correo y contraseña). |

## Base de datos

- La base local vive en `data/invoices.sqlite` y no se versiona. Puedes cambiar la ruta con la variable de entorno `DATABASE_PATH`.
- `src/lib/server/db/schema.ts` define las tablas con Drizzle ORM.
- `src/lib/server/db/client.ts` abre SQLite, activa WAL, claves foráneas y `busy_timeout`, y crea el cliente de Drizzle.
- `src/lib/server/db/index.ts` expone la conexión que usará la aplicación.
- `drizzle/` contiene las migraciones SQL generadas; se versionan.
- `scripts/seed.ts` carga la configuración inicial, la clienta y la factura `HDLC-2026-001`.
- `scripts/create-admin.ts` crea la cuenta de administrador.
- `admin_users` guarda el correo y el hash Argon2id de la contraseña; `sessions` guarda solo el hash SHA-256 del token de sesión, su vencimiento y el administrador asociado.

Los importes se guardan en **centavos** (enteros). Las cantidades se guardan en **milésimas de unidad** (`1.5` se almacena como `1500`). Cuando una factura se emite, se copian a la fila los datos del emisor y del cliente como instantáneas JSON para que editar la configuración o al cliente no altere documentos ya emitidos.

## Autenticación

- La contraseña se protege con **Argon2id**. El hash es lo único que se guarda en SQLite.
- Al iniciar sesión se genera un token aleatorio de 32 bytes. La cookie `admin_session` lleva el token; la base de datos solo conserva su hash SHA-256. La sesión vence a los 30 días.
- La cookie es `HttpOnly` y `SameSite=Lax`. SvelteKit añade `Secure` automáticamente en producción, excepto sobre `http://localhost`.
- `src/hooks.server.ts` valida la cookie en cada petición, llena `event.locals.admin` y `event.locals.session`, redirige a `/login` cuando se intenta entrar a `/admin` sin sesión y elimina cookies inválidas.
- El botón **Cerrar sesión** elimina la sesión de la base de datos y borra la cookie.

## Estructura

- `src/routes/+layout.svelte` — plantilla raíz; importa los estilos globales y el favicon.
- `src/routes/+page.svelte` — página de inicio provisional.
- `src/routes/login/` — formulario de inicio de sesión y su acción de servidor.
- `src/routes/admin/` — panel protegido provisional; por ahora confirma la sesión y permite cerrarla.
- `src/hooks.server.ts` — protección de rutas y carga de la sesión en `event.locals`.
- `src/app.css` — variables de diseño y estilos globales.
- `src/lib/server/auth.ts`, `password.ts`, `email.ts` — sesiones, hash de contraseña y normalización de correo.
- `src/lib/server/db/` — esquema, conexión y cliente de base de datos.
- `drizzle/` — migraciones SQL versionadas.
- `scripts/` — tareas de línea de comandos, como la carga de datos iniciales.
- `data/` — datos locales ignorados por Git.
- `reference/HDLC-2026-001.html` — factura original conservada como referencia visual y de impresión.
- `static/` — archivos públicos.
- `vite.config.ts` — configuración de SvelteKit y del adaptador de Node.
