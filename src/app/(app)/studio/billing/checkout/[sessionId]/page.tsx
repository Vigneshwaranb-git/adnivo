import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/lib/db";
import { requireStudioContext } from "@/lib/auth/session";
import { StatusNote } from "@/components/marketing/section";
import { SandboxCheckout } from "@/components/dashboard/billing-controls";
import { sandboxCompleteAction } from "@/modules/billing/actions";
import { getPaymentProvider } from "@/modules/billing/payment/sandbox";
import { formatMoney } from "@/modules/billing/plans";

export const metadata: Metadata = { title: "Sandbox checkout" };

export default async function SandboxCheckoutPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const { actor } = await requireStudioContext();
  const { sessionId } = await params;
  const provider = getPaymentProvider();
  if (!provider?.isSandbox || !z.uuid().safeParse(sessionId).success) notFound();

  const [row] = await db()
    .select({ session: schema.checkoutSessions, plan: schema.plans })
    .from(schema.checkoutSessions)
    .innerJoin(schema.plans, eq(schema.plans.id, schema.checkoutSessions.planId))
    .where(and(eq(schema.checkoutSessions.id, sessionId), eq(schema.checkoutSessions.workspaceId, actor.workspaceId)));
  if (!row) notFound();

  return (
    <div className="max-w-xl">
      <h1 className="mt-2 font-display text-3xl font-bold text-navy">Sandbox checkout</h1>
      <div className="mt-6"><StatusNote><strong>SANDBOX. No real payment will be taken.</strong> This page stands in for a payment provider so the billing flow can be tested.</StatusNote></div>
      <p className="mt-6 text-navy">
        {row.plan.name} plan · {formatMoney(row.plan.priceMinorUnits, row.plan.currency)} / month <span className="text-sm text-muted">(indicative)</span>
      </p>
      <div className="mt-6">
        {row.session.status === "open" ? (
          <SandboxCheckout onComplete={sandboxCompleteAction.bind(null, row.session.id)} />
        ) : (
          <p className="text-sm text-muted">This checkout session is {row.session.status}.</p>
        )}
      </div>
    </div>
  );
}
