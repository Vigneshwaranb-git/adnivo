"use server";
import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db, schema } from "@/lib/db";
import { requireStudioContext } from "@/lib/auth/session";
import { ForbiddenError, canManage } from "@/modules/workspaces/permissions";
import type { FormState } from "@/modules/users/actions";
import { getPaymentProvider, signSandboxBody } from "./payment/sandbox";
import { BillingError, getPlanByKey, requestCancellation } from "./subscriptions";
import { handleWebhook } from "./webhook";

function toError(e: unknown): FormState {
  if (e instanceof ForbiddenError || e instanceof BillingError) return { error: e.message };
  console.error("[billing] unexpected error", e instanceof Error ? e.name : "unknown");
  return { error: "Something went wrong. Please try again." };
}

export async function startCheckoutAction(planKey: string): Promise<FormState> {
  const { actor } = await requireStudioContext();
  const provider = getPaymentProvider();
  if (!provider) return { error: "Billing is not available in this environment." };
  if (!canManage(actor.role)) return { error: "Only owners and admins can manage billing." };
  const plan = await getPlanByKey(planKey);
  if (!plan || !plan.active || plan.priceMinorUnits <= 0) return { error: "That plan is not available." };

  const [session] = await db()
    .insert(schema.checkoutSessions)
    .values({ workspaceId: actor.workspaceId, planId: plan.id, provider: provider.key, createdBy: actor.userId })
    .returning();
  const { redirectUrl } = await provider.createCheckout({ sessionId: session.id });
  redirect(redirectUrl);
}

/** Sandbox only: plays the role of the provider by sending a SIGNED event through the real webhook handler. */
export async function sandboxCompleteAction(sessionId: string, outcome: "success" | "failure"): Promise<FormState> {
  const { actor } = await requireStudioContext();
  const provider = getPaymentProvider();
  if (!provider?.isSandbox) return { error: "Sandbox checkout is not available." };
  const [session] = await db()
    .select()
    .from(schema.checkoutSessions)
    .where(and(eq(schema.checkoutSessions.id, sessionId), eq(schema.checkoutSessions.workspaceId, actor.workspaceId)));
  if (!session || session.status !== "open") return { error: "This checkout session is no longer open." };

  const paymentId = `sbx_pay_${randomUUID()}`;
  const event =
    outcome === "success"
      ? { id: `evt_${randomUUID()}`, type: "checkout.completed", data: { sessionId, paymentId } }
      : { id: `evt_${randomUUID()}`, type: "payment.failed", data: { workspaceId: actor.workspaceId, paymentId, sessionId } };
  const body = JSON.stringify(event);
  try {
    await handleWebhook(provider, body, signSandboxBody(body));
  } catch (e) {
    return toError(e);
  }
  revalidatePath("/studio/billing");
  redirect(`/studio/billing?checkout=${outcome}`);
}

export async function cancelSubscriptionAction(cancel: boolean): Promise<FormState> {
  const { actor } = await requireStudioContext();
  try {
    await requestCancellation(actor, cancel);
  } catch (e) {
    return toError(e);
  }
  revalidatePath("/studio/billing");
  return { saved: true };
}
