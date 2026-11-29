import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { requireStudioContext } from "@/lib/auth/session";
import { StatusNote } from "@/components/marketing/section";
import { CancelControls, PlanButton } from "@/components/dashboard/billing-controls";
import { cancelSubscriptionAction, startCheckoutAction } from "@/modules/billing/actions";
import { getBalance } from "@/modules/billing/credits";
import { getPaymentProvider } from "@/modules/billing/payment/sandbox";
import { entitlementConfig, formatMoney } from "@/modules/billing/plans";
import { getBillingState, listActivePlans } from "@/modules/billing/subscriptions";
import { canManage } from "@/modules/workspaces/permissions";

export const metadata: Metadata = { title: "Billing" };

export default async function BillingPage({ searchParams }: { searchParams: Promise<{ checkout?: string }> }) {
  const { actor } = await requireStudioContext();
  const { checkout } = await searchParams;
  const [{ subscription, plan, entitlements }, plans, balance, payments] = await Promise.all([
    getBillingState(actor.workspaceId),
    listActivePlans(),
    getBalance(actor.workspaceId),
    db().select().from(schema.payments).where(eq(schema.payments.workspaceId, actor.workspaceId)).orderBy(desc(schema.payments.createdAt)).limit(20),
  ]);
  const provider = getPaymentProvider();
  const manage = canManage(actor.role);
  const paid = plan.priceMinorUnits > 0;

  return (
    <div className="max-w-4xl">
      <h1 className="mt-2 font-display text-3xl font-bold text-navy">Billing</h1>

      <div className="mt-6 space-y-3">
        {provider?.isSandbox ? (
          <StatusNote>
            <strong>Sandbox billing.</strong> No real payment is taken. Prices and allowances are indicative placeholders
            for testing and have not been validated.
          </StatusNote>
        ) : (
          <StatusNote>Paid plans are not available yet. No payment provider is configured, so no charges can be made.</StatusNote>
        )}
        {checkout === "success" && <p role="status" className="rounded-lg border border-green-300 bg-green-50 px-3 py-2 text-sm text-green-900">Sandbox payment confirmed. Your plan is active.</p>}
        {checkout === "failure" && <p role="alert" className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">Sandbox payment failed. Your plan was not changed.</p>}
        {subscription.status === "past_due" && (
          <p role="alert" className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
            Your last payment failed. Your plan stays active until {subscription.graceUntil?.toISOString().slice(0, 10)}, then reverts to Free.
          </p>
        )}
      </div>

      <section className="mt-8 rounded-2xl border border-border p-6">
        <h2 className="font-display text-xl font-semibold text-navy">Current plan: {plan.name}</h2>
        <p className="mt-1 text-sm text-muted">
          {paid ? `${formatMoney(plan.priceMinorUnits, plan.currency)} / month (indicative)` : "Free"} · {balance} credits available
        </p>
        <ul className="mt-3 list-disc pl-5 text-sm text-muted">
          <li>Up to {entitlements.maxProjects} active projects</li>
          <li>{entitlements.monthlyCredits > 0 ? `${entitlements.monthlyCredits} credits each period` : `${entitlements.trialCredits} one-time trial credits`}</li>
        </ul>
        {paid && subscription.currentPeriodEnd && (
          <p className="mt-3 text-sm text-muted">
            {subscription.cancelAtPeriodEnd ? "Ends" : "Renews"} on {subscription.currentPeriodEnd.toISOString().slice(0, 10)}
          </p>
        )}
        {paid && manage && (
          <div className="mt-4">
            <CancelControls cancelling={subscription.cancelAtPeriodEnd} onToggle={cancelSubscriptionAction} />
          </div>
        )}
      </section>

      <h2 className="mt-10 font-display text-xl font-semibold text-navy">Plans</h2>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {plans.map((p) => {
          const e = entitlementConfig.parse(p.entitlementConfig);
          const current = p.id === plan.id;
          return (
            <div key={p.id} className="rounded-2xl border border-border p-5">
              <h3 className="font-display text-lg font-semibold text-navy">{p.name}</h3>
              <p className="text-sm text-muted">{p.priceMinorUnits > 0 ? `${formatMoney(p.priceMinorUnits, p.currency)} / month · indicative` : "Free"}</p>
              <p className="mt-2 text-sm text-muted">{e.maxProjects} projects · {e.monthlyCredits > 0 ? `${e.monthlyCredits} credits / period` : `${e.trialCredits} trial credits`}</p>
              <div className="mt-3">
                {current ? (
                  <span className="text-sm font-semibold text-brand">Current plan</span>
                ) : p.priceMinorUnits > 0 && provider && manage ? (
                  <PlanButton label={`Switch to ${p.name} (sandbox)`} onClick={startCheckoutAction.bind(null, p.key)} />
                ) : p.priceMinorUnits > 0 ? (
                  <span className="text-sm text-muted">{manage ? "Unavailable" : "Only owners and admins can change plans"}</span>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-xs text-muted">Plan changes take effect immediately with no proration in this release. Downgrading to Free: cancel at period end.</p>

      <h2 className="mt-10 font-display text-xl font-semibold text-navy">Payment history</h2>
      {payments.length === 0 ? (
        <p className="mt-3 text-sm text-muted">No payments yet.</p>
      ) : (
        <table className="mt-3 w-full text-sm">
          <thead className="text-left text-muted"><tr><th className="py-2">Date (UTC)</th><th>Description</th><th>Amount</th><th>Status</th></tr></thead>
          <tbody>
            {payments.map((p) => (
              <tr key={p.id} className="border-t border-border">
                <td className="py-2">{p.createdAt.toISOString().slice(0, 10)}</td>
                <td>{p.description} <span className="text-xs text-muted">({p.provider})</span></td>
                <td>{formatMoney(p.amountMinorUnits, p.currency)}</td>
                <td className="capitalize">{p.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
