# Adnivo

AI-powered creative production workspace for video and static ads. Product spec: `CLAUDE.md`. Plan and status: `IMPLEMENTATION_PLAN.md`.

## Develop
```bash
cp .env.example .env.local   # then set AUTH_SECRET (openssl rand -base64 32)
npm install
docker compose up -d
npm run db:migrate
npm run dev      # http://localhost:3000
npm run lint && npm run typecheck && npm test && npm run build
```

## Run everything in Docker
```bash
docker compose up --build -d     # db + migrations + app  ->  http://localhost:3000
docker compose logs -f app       # verification/reset links are printed here (no real email is sent)
docker compose down              # stop (data is kept in volumes; add -v to wipe)
```
Needs `.env.local` with `AUTH_SECRET` (the container overrides `DATABASE_URL`). To verify a test account without the email link: `npm run dev:verify -- you@example.com`.
For hot-reload development instead: `docker compose up -d db`, then `npm run dev`.

## Real email (SMTP)
By default (`EMAIL_PROVIDER=console`) no email is sent; links are printed to the server log.
To send real email (e.g. Gmail): create an App Password (Google Account > Security > 2-Step Verification > App passwords),
set `SMTP_PASS` in `.env.local`, set `EMAIL_PROVIDER=smtp`, then restart (`docker compose up -d`).
Verify delivery without signing up: `npm run email:test -- you@example.com`. Never commit `.env.local`.

## Admin and support
Users submit requests at **Help** in Studio (including account/data deletion). Admins (verified emails listed in `ADMIN_EMAILS`) use `/admin` for workspace lookup, subscription/job diagnostics, audited credit adjustments and support triage.
See `docs/` for architecture, database, billing, security and deployment notes.

## Status
- Phase 0: scaffold, design tokens, lint/type/build pass. Env validation, DB and migrations are next.
- Phase 1: marketing site and 14 public pages, with honest placeholder states.
- Phase 2: signup, email verification, login, logout, password reset, onboarding, settings (verification emails are logged to the server console in dev).
- No provider integrations (Google Vids, Canva, payments) are implemented or simulated.
