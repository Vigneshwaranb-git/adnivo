import "server-only";
import { and, eq, ne, sql } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { ForbiddenError, canManage, type ActorContext } from "@/modules/workspaces/permissions";
import { grantCredits } from "./credits";
import { FREE_PLAN_KEY, PLAN_DEFS, entitlementConfig, type Entitlements } from "./plans";

export class BillingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BillingError";
  }
}
export class LimitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LimitError";
  }
}

const GRACE_DAYS = 3;
const DAY = 24 * 60 * 60 * 1000;
let plansSynced = false;

/** Upsert the central plan catalogue into the database (once per process). */
export async function ensurePlans() {
  if (plansSynced) return;
  for (const p of PLAN_DEFS) {
    const values = {
      key: p.key,
      name: p.name,
      active: p.active,
      billingInterval: p.billingInterval,
      currency: p.currency,
      priceMinorUnits: p.priceMinorUnits,
      entitlementConfig: p.entitlements as unknown as Record<string, unknown>,
    };
    await db()
      .insert(schema.plans)
      .values(values)
      .onConflictDoUpdate({ target: schema.plans.key, set: { ...values, updatedAt: new Date() } });
  }
  plansSynced = true;
}

export async function getPlanByKey(key: string) {
  await ensurePlans();
  const [row] = await db().select().from(schema.plans).where(eq(schema.plans.key, key)).limit(1);
  return row ?? null;
}

export async function listActivePlans() {
  await ensurePlans();
  return db().select().from(schema.plans).where(eq(schema.plans.active, true));
}

/** Idempotent: every workspace gets a Free subscription, a credit account and its one-time trial grant. */
export async function ensureBilling(workspaceId: string) {
  const free = await getPlanByKey(FREE_PLAN_KEY);
  if (!free) throw new BillingError("Free plan is missing.");
  await db()
    .insert(schema.subscriptions)
    .values({ workspaceId, planId: free.id, provider: "none", status: "active", currentPeriodEnd: null })
    .onConflictDoNothing();
  const trial = entitlementConfig.parse(free.entitlementConfig).trialCredits;
  if (trial > 0) await grantCredits(workspaceId, trial, `trial:${workspaceId}`, "Free trial credits");
}

async function downgradeToFree(workspaceId: string) {
  const free = await getPlanByKey(FREE_PLAN_KEY);
  await db()
    .update(schema.subscriptions)
    .set({
      planId: free!.id,
      provider: "none",
      providerSubscriptionId: null,
      status: "active",
      cancelAtPeriodEnd: false,
      graceUntil: null,
      currentPeriodEnd: null,
      updatedAt: new Date(),
    })
    .where(eq(schema.subscriptions.workspaceId, workspaceId));
}

/** Lazy period reconciliation (no scheduler yet): ends cancelled-at-period-end plans and expired grace periods. */
async function reconcile(workspaceId: string) {
  const [s] = await db().select().from(schema.subscriptions).where(eq(schema.subscriptions.workspaceId, workspaceId));
  if (!s) return;
  const now = Date.now();
  const periodOver = s.currentPeriodEnd && s.currentPeriodEnd.getTime() < now;
  const graceOver = s.status === "past_due" && s.graceUntil && s.graceUntil.getTime() < now;
  if ((s.cancelAtPeriodEnd && periodOver) || graceOver) await downgradeToFree(workspaceId);
}

export async function getBillingState(workspaceId: string) {
  await ensureBilling(workspaceId);
  await reconcile(workspaceId);
  const [row] = await db()
    .select({ sub: schema.subscriptions, plan: schema.plans })
    .from(schema.subscriptions)
    .innerJoin(schema.plans, eq(schema.plans.id, schema.subscriptions.planId))
    .where(eq(schema.subscriptions.workspaceId, workspaceId))
    .limit(1);
  if (!row) throw new BillingError("Subscription missing.");
  return { subscription: row.sub, plan: row.plan, entitlements: entitlementConfig.parse(row.plan.entitlementConfig) };
}

export async function getEntitlements(workspaceId: string): Promise<Entitlements> {
  return (await getBillingState(workspaceId)).entitlements;
}

export async function assertCanCreateProject(workspaceId: string) {
  const e = await getEntitlements(workspaceId);
  // Archived projects do not count toward the limit.
  const [{ count }] = await db()
    .select({ count: sql<number>`count(*)::int` })
    .from(schema.projects)
    .where(and(eq(schema.projects.workspaceId, workspaceId), ne(schema.projects.status, "archived")));
  if (count >= e.maxProjects) {
    throw new LimitError(`Your plan allows ${e.maxProjects} active projects. Archive a project or upgrade your plan.`);
  }
}

export async function assertCanCreateBrandKit(workspaceId: string) {
  const e = await getEntitlements(workspaceId);
  const [{ count }] = await db()
    .select({ count: sql<number>`count(*)::int` })
    .from(schema.brandKits)
    .where(eq(schema.brandKits.workspaceId, workspaceId));
  if (count >= e.maxBrandKits) {
    throw new LimitError(
      `Your plan allows ${e.maxBrandKits} brand kit${e.maxBrandKits === 1 ? "" : "s"}. Upgrade your plan to add more.`,
    );
  }
}

/**
 * Activate (or renew) a paid plan for a workspace and grant that period's credits. Idempotent per period:
 * the credit grant key includes the period start, so replayed events never double-grant.
 */
export async function applyPlan(
  workspaceId: string,
  planKey: string,
  opts: { provider: string; providerSubscriptionId?: string; periodStart: Date; periodEnd: Date },
) {
  const plan = await getPlanByKey(planKey);
  if (!plan) throw new BillingError("Unknown plan.");
  await ensureBilling(workspaceId);
  const ent = entitlementConfig.parse(plan.entitlementConfig);

  await db().transaction(async (tx) => {
    await tx
      .update(schema.subscriptions)
      .set({
        planId: plan.id,
        provider: opts.provider,
        providerSubscriptionId: opts.providerSubscriptionId ?? null,
        status: "active",
        currentPeriodStart: opts.periodStart,
        currentPeriodEnd: opts.periodEnd,
        cancelAtPeriodEnd: false,
        graceUntil: null,
        updatedAt: new Date(),
      })
      .where(eq(schema.subscriptions.workspaceId, workspaceId));
    if (ent.monthlyCredits > 0) {
      await grantCredits(
        workspaceId,
        ent.monthlyCredits,
        `period:${workspaceId}:${plan.key}:${opts.periodStart.toISOString()}`,
        `${plan.name} plan credits`,
        {},
        tx,
      );
    }
    await tx.insert(schema.auditLogs).values({
      workspaceId,
      action: "subscription.activated",
      resourceType: "subscription",
      resourceId: workspaceId,
      metadata: { plan: plan.key },
    });
  });
}

export async function markPaymentFailed(workspaceId: string) {
  await db()
    .update(schema.subscriptions)
    .set({ status: "past_due", graceUntil: new Date(Date.now() + GRACE_DAYS * DAY), updatedAt: new Date() })
    .where(and(eq(schema.subscriptions.workspaceId, workspaceId), eq(schema.subscriptions.status, "active")));
}

export async function endSubscription(workspaceId: string) {
  await downgradeToFree(workspaceId);
}

/** Owner/admin only. Takes effect at period end (no mid-period proration in this release). */
export async function requestCancellation(ctx: ActorContext, cancel: boolean) {
  if (!canManage(ctx.role)) throw new ForbiddenError("Only owners and admins can manage billing.");
  const { subscription, plan } = await getBillingState(ctx.workspaceId);
  if (plan.key === FREE_PLAN_KEY) throw new BillingError("The Free plan has nothing to cancel.");
  await db()
    .update(schema.subscriptions)
    .set({ cancelAtPeriodEnd: cancel, updatedAt: new Date() })
    .where(eq(schema.subscriptions.id, subscription.id));
  await db().insert(schema.auditLogs).values({
    workspaceId: ctx.workspaceId,
    actorUserId: ctx.userId,
    action: cancel ? "subscription.cancel_requested" : "subscription.cancel_withdrawn",
    resourceType: "subscription",
    resourceId: subscription.id,
  });
}
