import type { Metadata } from "next";
import { requireStudioContext } from "@/lib/auth/session";
import { StatusNote } from "@/components/marketing/section";
import { getBalance, listLedger } from "@/modules/billing/credits";
import { getBillingState } from "@/modules/billing/subscriptions";

export const metadata: Metadata = { title: "Usage & credits" };

const LABEL: Record<string, string> = {
  grant: "Credits added",
  reserve: "Reserved",
  consume: "Used",
  release: "Released",
  refund: "Refunded",
  adjustment: "Adjustment",
  expiry: "Expired",
};

export default async function UsagePage() {
  const { actor } = await requireStudioContext();
  const [balance, ledger, { plan }] = await Promise.all([
    getBalance(actor.workspaceId),
    listLedger(actor.workspaceId, 50),
    getBillingState(actor.workspaceId),
  ]);
  return (
    <div className="max-w-3xl">
      <h1 className="mt-2 font-display text-3xl font-bold text-navy">Usage &amp; credits</h1>
      <p className="mt-4 font-display text-5xl font-bold text-brand">{balance}</p>
      <p className="text-sm text-muted">credits available · {plan.name} plan</p>
      <div className="mt-6">
        <StatusNote>
          Today every workflow is a manual handoff: Adnivo generates nothing, so these workflows use 0 credits. Credits
          will be reserved and used when an automated generation provider is connected.
        </StatusNote>
      </div>
      <h2 className="mt-10 font-display text-xl font-semibold text-navy">History</h2>
      {ledger.length === 0 ? (
        <p className="mt-3 text-sm text-muted">No credit activity yet.</p>
      ) : (
        <table className="mt-3 w-full text-sm">
          <thead className="text-left text-muted"><tr><th className="py-2">Date (UTC)</th><th>Type</th><th>Description</th><th className="text-right">Change</th><th className="text-right">Balance</th></tr></thead>
          <tbody>
            {ledger.map((l) => (
              <tr key={l.id} className="border-t border-border">
                <td className="py-2">{l.createdAt.toISOString().slice(0, 16).replace("T", " ")}</td>
                <td>{LABEL[l.type]}</td>
                <td className="text-muted">{l.description}</td>
                <td className="text-right">{l.amount > 0 ? `+${l.amount}` : l.amount}</td>
                <td className="text-right">{l.balanceAfter}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
