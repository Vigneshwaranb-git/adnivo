import "server-only";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { applyPlan, endSubscription, getBillingState, getPlanByKey, markPaymentFailed } from "./subscriptions";
import { InvalidSignatureError, type PaymentEvent, type PaymentProvider } from "./payment/types";
import { logError } from "@/lib/logging";

const PERIOD_MS = 30 * 24 * 60 * 60 * 1000;

export type WebhookResult = { status: "processed" | "duplicate" | "ignored" };

/**
 * Verifies the signature, records the event exactly once (unique provider_event_id) and applies it.
 * Safe to call repeatedly with the same event: duplicates change nothing.
 */
export async function handleWebhook(provider: PaymentProvider, rawBody: string, signature: string | null): Promise<WebhookResult> {
  const event = provider.verifyAndParseWebhook(rawBody, signature); // throws InvalidSignatureError

  const inserted = await db()
    .insert(schema.paymentEvents)
    .values({
      provider: provider.key,
      providerEventId: event.id,
      eventType: event.type,
      safePayloadMetadata: { type: event.type }, // never store raw payloads or secrets
    })
    .onConflictDoNothing()
    .returning({ id: schema.paymentEvents.id });

  let rowId: string;
  if (inserted.length) {
    rowId = inserted[0].id;
  } else {
    const [existing] = await db()
      .select()
      .from(schema.paymentEvents)
      .where(and(eq(schema.paymentEvents.provider, provider.key), eq(schema.paymentEvents.providerEventId, event.id)));
    if (existing.processingStatus === "processed" || existing.processingStatus === "ignored") return { status: "duplicate" };
    rowId = existing.id; // previously failed or interrupted: safe to retry because handlers are idempotent
  }

  try {
    const outcome = await apply(provider, event);
    await db()
      .update(schema.paymentEvents)
      .set({ processingStatus: outcome === "ignored" ? "ignored" : "processed", processedAt: new Date() })
      .where(eq(schema.paymentEvents.id, rowId));
    return { status: outcome };
  } catch (e) {
    await db().update(schema.paymentEvents).set({ processingStatus: "failed" }).where(eq(schema.paymentEvents.id, rowId));
    logError("billing.webhook_failed", e, { eventType: event.type });
    throw e;
  }
}

async function recordPayment(
  workspaceId: string,
  provider: string,
  paymentId: string,
  plan: { priceMinorUnits: number; currency: string; name: string },
  status: "succeeded" | "failed",
  subscriptionId?: string,
) {
  await db()
    .insert(schema.payments)
    .values({
      workspaceId,
      subscriptionId,
      provider,
      providerPaymentId: paymentId,
      // The amount always comes from OUR plan catalogue, never from the event payload.
      amountMinorUnits: plan.priceMinorUnits,
      currency: plan.currency,
      status,
      description: `${plan.name} plan`,
    })
    .onConflictDoNothing();
}

async function apply(provider: PaymentProvider, event: PaymentEvent): Promise<"processed" | "ignored"> {
  switch (event.type) {
    case "checkout.completed": {
      const [session] = await db().select().from(schema.checkoutSessions).where(eq(schema.checkoutSessions.id, event.data.sessionId));
      // Only an OPEN session can be completed: replays under a new event id must not re-activate or re-grant.
      if (!session || session.provider !== provider.key || session.status !== "open") return "ignored";
      const [plan] = await db().select().from(schema.plans).where(eq(schema.plans.id, session.planId));
      if (!plan || !plan.active) return "ignored";
      const now = new Date();
      await applyPlan(session.workspaceId, plan.key, {
        provider: provider.key,
        providerSubscriptionId: `${provider.key}_sub_${session.workspaceId}`,
        periodStart: now,
        periodEnd: new Date(now.getTime() + PERIOD_MS),
      });
      const { subscription } = await getBillingState(session.workspaceId);
      await recordPayment(session.workspaceId, provider.key, event.data.paymentId, plan, "succeeded", subscription.id);
      await db().update(schema.checkoutSessions).set({ status: "completed" }).where(eq(schema.checkoutSessions.id, session.id));
      return "processed";
    }
    case "payment.failed": {
      const { workspaceId } = event.data;
      const { plan, subscription } = await getBillingState(workspaceId);
      let target = plan;
      if (event.data.sessionId) {
        const [s] = await db().select().from(schema.checkoutSessions).where(and(eq(schema.checkoutSessions.id, event.data.sessionId), eq(schema.checkoutSessions.workspaceId, workspaceId)));
        if (s) {
          const [p] = await db().select().from(schema.plans).where(eq(schema.plans.id, s.planId));
          if (p) target = p;
          await db().update(schema.checkoutSessions).set({ status: "failed" }).where(eq(schema.checkoutSessions.id, s.id));
        }
      }
      await recordPayment(workspaceId, provider.key, event.data.paymentId, target, "failed", subscription.id);
      // A failed first checkout does not change the plan; a failed renewal on a paid plan starts the grace period.
      if (plan.priceMinorUnits > 0 && !event.data.sessionId) await markPaymentFailed(workspaceId);
      return "processed";
    }
    case "invoice.paid": {
      const { workspaceId } = event.data;
      const { plan, subscription } = await getBillingState(workspaceId);
      if (plan.priceMinorUnits === 0 || !subscription.currentPeriodEnd) return "ignored";
      const start = subscription.currentPeriodEnd;
      await applyPlan(workspaceId, plan.key, {
        provider: provider.key,
        providerSubscriptionId: subscription.providerSubscriptionId ?? undefined,
        periodStart: start,
        periodEnd: new Date(start.getTime() + PERIOD_MS),
      });
      await recordPayment(workspaceId, provider.key, event.data.paymentId, plan, "succeeded", subscription.id);
      return "processed";
    }
    case "subscription.canceled": {
      await endSubscription(event.data.workspaceId);
      return "processed";
    }
  }
}

export { InvalidSignatureError, getPlanByKey };
