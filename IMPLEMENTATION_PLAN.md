# Adnivo — Implementation Plan

Source of truth: `CLAUDE.md`. Status legend: ✅ done · 🚧 in progress · ⏳ planned · 🔒 blocked.

## Detected stack (Phase 0)
Empty repo → recommended stack: Next.js (App Router, `src/`), strict TypeScript, Tailwind v4, ESLint.
To add: Drizzle ORM + PostgreSQL (docker compose locally), Zod, Vitest, Playwright.
Note: this Next.js version has breaking changes — consult `node_modules/next/dist/docs/` before using framework APIs.

## Phases
| # | Phase | Status | Acceptance |
|---|-------|--------|------------|
| 0 | Repo & architecture (lint, types, env validation, DB + migrations, tokens) | ✅ except CI workflow and Playwright E2E ⏳ | runs locally, typecheck + lint pass, migration applies |
| 1 | Marketing site (14 pages) | ✅ (example gallery omitted: no original assets yet) | responsive, accessible, SEO metadata, no dead CTA |
| 2 | Auth, onboarding, settings | ✅ verified manually via HTTP; browser E2E ⏳ | register/verify/login/logout/reset; users see only their workspace |
| 3 | Studio core (dashboard, projects) | ✅ (brand kits, library, usage, billing nav deferred) | project CRUD, isolation tested |
| 4 | Adnivo Motion (video brief → job → import) | ✅ manual handoff only; no automated generation | brief versioning, persisted jobs, manual import |
| 5 | Adnivo Design (static brief → handoff/import) | ✅ manual handoff only; no Canva integration | same, for static |
| 6 | Plans, entitlements, credit ledger, billing | ⏳ | atomic ledger, idempotent webhooks, sandbox adapter |
| 7a | Brand kits + creative library | ✅ logo upload, default kit prefill, library filters/details/delete |
| 7b | Admin, support, logging, CI, docs | ✅ Playwright E2E, hosted error tracking, CSP, real storage still open | release gates in CLAUDE.md §11 |

## Risks / blockers
- 🔒 **Google Vids**: public API for generation unverified → manual handoff/import only until verified.
- 🔒 **Canva**: Connect/Apps SDK capabilities and app review unverified → handoff/import only.
- 🔒 **Payments**: Razorpay/Stripe merchant eligibility + credentials → sandbox adapter, clearly labelled.
- 🔒 **Email**: provider + sending domain needed for verification/reset mails (dev: log-to-console adapter).
- Brand name/domain/trademark not legally cleared. Legal pages are drafts pending professional review.

## Honesty rules in the UI
- No fake testimonials, logos, stats, ratings.
- Pricing shown as "to be announced" until validated.
- Google/Canva described as third-party providers; no partnership claims.
- Auth/Studio screens not yet built are labelled "coming in a later phase", not faked.

## Env vars (so far)
See `.env.example`. Phase 0/1 need only `NEXT_PUBLIC_APP_URL`.

## Decisions
- Auth: Better Auth (email+password, required email verification, DB sessions) on our own Postgres via Drizzle.
- Email: `console` adapter only (logs links, sends nothing, rejected in production). Real provider = blocker before launch.
- Sessions are read only through `src/lib/auth/session.ts` behind Suspense (Cache Components).
- Rate limits: Better Auth in-memory store; move to shared storage before multi-instance deployment.
- Local DB: `docker compose up -d` (port 54329), `npm run db:migrate`.
