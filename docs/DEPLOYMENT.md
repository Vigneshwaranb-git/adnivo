# Deployment

**Status: not deployed anywhere.** Only local Docker is verified. Nothing below has been exercised against a real host.

## Local (verified)
`docker compose up --build -d` runs db + one-off migrate + app on http://localhost:3000. Needs `.env.local` with `AUTH_SECRET`. Compose sets `APP_ENV=local` and `PAYMENT_PROVIDER=sandbox`.

## Environments
Keep local / staging / production separate, each with its own database, `AUTH_SECRET`, email and (later) payment credentials. Never reuse the local compose credentials.

## Required in a real environment
| Variable | Notes |
|---|---|
| `NEXT_PUBLIC_APP_URL` | public https URL (also drives secure cookies and HSTS) |
| `DATABASE_URL` | managed Postgres, least-privilege user |
| `AUTH_SECRET` | >= 32 random chars, unique per environment |
| `EMAIL_PROVIDER=smtp` + `SMTP_*`, `EMAIL_FROM` | `console` is refused in production |
| `ADMIN_EMAILS` | comma-separated verified emails, or empty to disable /admin |
| `PAYMENT_PROVIDER` | leave `none` until a real provider is integrated; `sandbox` is refused in production |
| `LOG_LEVEL` | default `info` |
Do NOT set `APP_ENV=local` outside a developer machine.

## Before the first real deploy (open items)
1. Host with persistent Postgres and a place for private files: replace `src/lib/storage/local.ts` with S3-compatible storage + signed URLs (local disk is lost on redeploy).
2. Shared rate-limit storage if running more than one instance.
3. Error tracking + alerting; ship the JSON logs somewhere searchable.
4. Add a CSP; run dependency audits.
5. Real payment provider, GST/tax and legal review of privacy/terms/refunds.
6. Backups and a tested restore for Postgres and file storage.

## Migrations and rollback
Run `npm run db:migrate` (or the compose `migrate` service) before starting the new version. Migrations are forward-only; to roll back, restore a backup taken before migrating and redeploy the previous image. Take a backup before every production migration.

## CI
`.github/workflows/ci.yml`: lint, type check, migrate, tests (Postgres service), production build, tracked-secrets check. It has not run on GitHub yet; confirm the first run is green.
