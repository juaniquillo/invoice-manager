# Backups and restore

[Docs index](README.md) · [Project README](../README.md)

Backups use SQLite’s online backup API, so WAL-mode writes are captured safely, and each snapshot is checked with `PRAGMA integrity_check`. Every snapshot also gets a SHA-256 checksum sidecar (`<name>.sqlite.sha256`) and is stored in each configured driver. The default local driver writes `invoices-YYYYMMDD-HHMMSS.sqlite` beside the database in `data/backups/`.

Create a backup at any time (the server can stay running):

```sh
npm run db:backup
```

List available backups and the exact refs accepted by restore:

```sh
npm run db:backups
```

## Backup drivers and configuration

Copy `.env.example` to `.env` to configure the drivers. The backup CLI scripts load `.env` from the project root when present; variables already set in your shell or scheduler take precedence. `.env` is ignored by Git, and credentials stay in the environment—never in SQLite or the browser.

```sh
# Local only (default)
BACKUP_DRIVERS=local
BACKUP_KEEP=30

# Local copy plus Cloudflare R2 / S3-compatible offsite copy
BACKUP_DRIVERS=local,s3
BACKUP_KEEP=30
S3_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com
S3_REGION=auto
S3_BUCKET=invoice-manager-backups
S3_ACCESS_KEY_ID=...
S3_SECRET_ACCESS_KEY=...
S3_PREFIX=invoice-manager/
```

| Variable                                                | Purpose                                                                                      |
| ------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `BACKUP_DRIVERS`                                        | Comma-separated targets: `local`, `s3`. Defaults to `local`.                                 |
| `BACKUP_DIR`                                            | Local destination; defaults to `data/backups` beside the database.                           |
| `BACKUP_KEEP`                                           | Number of recent `invoices-*` backups kept per driver; `0` keeps all. Defaults to `30`.      |
| `S3_ENDPOINT`                                           | Custom S3 API endpoint such as R2 or MinIO. Omit for AWS S3 virtual-hosted endpoints.        |
| `S3_REGION`                                             | `auto` for R2 (default when `S3_ENDPOINT` is set); required for AWS when no endpoint is set. |
| `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | Required when `s3` is enabled.                                                               |
| `S3_SESSION_TOKEN`                                      | Optional temporary-credential token.                                                         |
| `S3_PREFIX`                                             | Key prefix inside the bucket; defaults to `invoice-manager/`.                                |
| `S3_FORCE_PATH_STYLE`                                   | Defaults to `true` when `S3_ENDPOINT` is set, `false` otherwise.                             |

The bucket must already exist. Use an API token or IAM user limited to object list/read/write/delete on the chosen bucket and prefix. R2 API tokens need object read and write access. Use HTTPS endpoints.

On each run:

- One snapshot is created and stored to every configured driver. A failure in one driver is reported and makes the command exit non-zero without hiding successful backups from other drivers.
- The local driver re-reads the written file and verifies its size and SHA-256.
- The S3 driver uploads both `<name>.sqlite` and `<name>.sqlite.sha256`, checks the remote size with `HEAD`, then downloads and re-hashes the objects. Failed upload verification removes the unverified remote objects.
- After a verified store, each driver prunes old `invoices-*` backups beyond `BACKUP_KEEP`. `pre-restore-*` safety backups are never pruned automatically. Prune failures are reported as warnings while the successful backup remains valid.

## Restore

```sh
npm run db:restore -- local:invoices-20261221-153045.sqlite
npm run db:restore -- s3:invoice-manager/invoices-20261221-153045.sqlite
npm run db:restore -- data/backups/invoices-20261221-153045.sqlite
```

Use the refs printed by `npm run db:backups`. A remote backup is downloaded to a temporary folder and removed afterward.

- **Stop the server first** before restoring.
- SHA-256 is verified before the SQLite checks. Local backups from older versions without a `.sha256` sidecar remain restorable; all S3 backups require the checksum sidecar.
- The script validates the backup file with `integrity_check`, `foreign_key_check`, and required-table checks.
- It asks for confirmation; add `--yes` for non-interactive use.
- Before replacing the current database, it creates a `pre-restore-YYYYMMDD-HHMMSS.sqlite` safety backup (with its own checksum sidecar).
- After copying the backup into place, it removes stale `-wal` / `-shm` files and verifies the restored database.
- Backups are not encrypted. Protect local backup folders and buckets, and restrict access to environment variables containing credentials.

Automatic scheduling is not built in. Run `npm run db:backup` from Windows Task Scheduler, cron, or another scheduler if you want regular backups; set the environment variables in that scheduler’s environment or in the project `.env`.

## Moving to another computer

A backup contains the full SQLite database: settings, clients, invoices, line items, the administrator account, and migration state. Restoring it is the supported way to migrate an existing installation.

1. Create a current backup on the old computer with `npm run db:backup`. If using S3/R2, wait for the upload to verify; otherwise copy the local `.sqlite` and `.sha256` files to the new computer.
2. Install the same or a newer app version on the new computer and configure `.env` if restoring from S3. Credentials and environment settings are not stored in the backup.
3. Stop the app on the new computer, then restore the local file or `s3:` reference as described above. Restore replaces the entire target database; any existing target data is captured in a `pre-restore-*` safety backup first.
4. If the backup came from an older app version, run `npm run db:migrate` to apply newer migrations.
5. Start the server and sign in with the administrator credentials from the old installation. Browser cookies are not part of the backup, and active sessions from the old installation are not reused automatically.

Backups are not a merge/selective import tool: restoring replaces the whole database. Use a backup, not a raw copy of `data/invoices.sqlite` while the server is running.
