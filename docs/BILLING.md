# Billing and credits

**Status: sandbox only.** No real payment provider is integrated; no real money moves. Prices and allowances in `src/modules/billing/plans.ts` are INDICATIVE PLACEHOLDERS and have not been validated commercially or reviewed for tax (GST).

## Plans and entitlements
Defined once in `plans.ts`, upserted into `plans`. Entitlements: monthly credits, one-time trial credits, max active projects, max brand kits. Enforced server-side (`assertCanCreateProject`, `assertCanCreateBrandKit`). Every workspace starts on Free with a one-time trial grant.

## Credit ledger (`credit_ledger`)
`amount` is the signed effect on the **available** balance: grant +, reserve -, release +, consume 0, refund +, adjustment +/-, expiry -.
- One write path (`post`) locks the account row, enforces idempotency and `balance >= 0`, appends, updates the cache atomically.
- Reserve -> then exactly one of consume | release. Refund only after consume. Duplicate calls return the original entry.
- Jobs reserve `provider.creditCost(jobType)` before the provider call. **The only real provider (manual handoff) costs 0**, so credits are not consumed today. The mechanism is tested with a test-only paid provider.
- Not implemented: expiry job, scheduled renewals, refund-to-card.

## Subscription lifecycle
active -> past_due (failed renewal, 3-day grace) -> reverts to Free after grace. Cancel = at period end. Reconciliation is **lazy** (runs when billing state is read); there is no scheduler yet. Plan changes apply immediately with no proration.

## Payment adapter and webhooks
`PaymentProvider` interface (`payment/types.ts`). Only `sandbox` exists, enabled when `PAYMENT_PROVIDER=sandbox` and not (production without `APP_ENV=local`).
Webhook (`POST /api/billing/webhook`, header `x-adnivo-signature`): verify HMAC over raw body -> record `payment_events` (unique) -> apply. Duplicates are ignored; checkout events apply only to an `open` session; the charged amount comes from our plan, never the payload.

## To go live (not done)
Choose Razorpay/Stripe after confirming merchant eligibility, recurring support, fees and GST; implement that adapter + its signature scheme; add refund workflow, invoices, a renewal scheduler; get tax/legal review.
