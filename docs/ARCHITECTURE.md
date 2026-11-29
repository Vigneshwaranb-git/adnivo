# Architecture

Modular monolith: one Next.js 16 app (App Router, Cache Components) + PostgreSQL. No microservices, no queue yet.

```
Browser -> Next.js (server components, server actions, route handlers)
              |-- src/modules/*  domain services (all workspace-scoped, typed, tested)
              |-- src/lib/*      db (Drizzle), auth (Better Auth), env, storage, email, logging
              '-- PostgreSQL     source of truth (migrations in drizzle/migrations)
Local disk (.storage)  <- private uploads, served only through authorised route handlers
```

## Modules (`src/modules`)
| Module | Responsibility |
|---|---|
| `workspaces` | membership, roles (owner/admin/editor/viewer), `ActorContext` |
| `projects` | project CRUD, plan limit |
| `briefs` | versioned, approval-gated video/static briefs (registry pattern) |
| `generation` | persisted jobs, state machine, idempotency, credit reserve/consume/release, imports |
| `providers` | adapter contracts; only `manual_handoff` exists (no Google Vids/Canva automation) |
| `billing` | plans, entitlements, credit ledger, subscriptions, sandbox payment adapter, signed webhooks |
| `brands`, `assets` | brand kits, validated logo uploads |
| `library` | creative library queries, permission-checked delete |
| `support`, `admin` | support requests; allow-listed admin tools (audited) |

## Key decisions
- **Authorization lives in services**, never in components. Every query takes an `ActorContext` resolved from the session and filters by `workspace_id`. Foreign ids behave like missing ones (404).
- **Auth**: Better Auth, email+password, verification required, DB sessions. Sessions are read only through `src/lib/auth/session.ts` (Suspense-safe).
- **Credits**: append-only ledger is the source of truth; `balance_cache` is updated in the same transaction under a row lock.
- **Jobs are persisted before any provider call**; idempotency keys prevent duplicates; transitions are compare-and-set.
- **Honesty rule**: nothing simulates provider success. Sandbox payment is labelled and disabled in production.
- **Cache Components**: anything reading cookies/headers/DB-per-user sits behind Suspense.

## Known gaps
No background worker (nothing long-running exists yet because nothing is generated), no hosted error tracker, local-disk storage, no E2E browser tests, in-memory auth rate limiter.
