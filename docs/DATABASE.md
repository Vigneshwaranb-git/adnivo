# Database

PostgreSQL 17, Drizzle ORM. Schema: `src/lib/db/schema.ts`. Migrations: `drizzle/migrations` (generated, reviewed, committed).

Commands: `npm run db:generate` (after editing the schema), `npm run db:migrate`.

| Migration | Adds |
|---|---|
| 0000 init | auth tables, profiles, workspaces, members, audit_logs |
| 0001 projects | projects |
| 0002 motion | creative_briefs, generation_jobs, creative_outputs |
| 0003 billing | plans, subscriptions, credit_accounts, credit_ledger, checkout_sessions, payment_events, payments |
| 0004 brands_assets | assets, brand_kits (one default per workspace via partial unique index) |
| 0005 support | support_requests |

## Conventions
- UUID primary keys (Better Auth tables use its own text ids). UTC `timestamptz`. Money in integer minor units; credits as integers.
- Every user-owned row carries `workspace_id`; indexes lead with it.
- Unique constraints back the idempotency guarantees: `generation_jobs(workspace_id, idempotency_key)`, `credit_ledger(workspace_id, idempotency_key)`, `payment_events(provider, provider_event_id)`, `payments(provider, provider_payment_id)`, `creative_briefs(project_id, creative_type, version)`.

## Retention and deletion (policy not yet decided)
- Deleting a workspace cascades to all of its rows; stored files are NOT removed automatically (manual cleanup today).
- Audit logs survive workspace deletion with a null workspace id.
- No automatic retention schedule exists. Decide and document one with legal advice before launch.
