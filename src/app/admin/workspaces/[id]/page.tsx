import Link from "next/link";
import { notFound } from "next/navigation";
import { randomUUID } from "node:crypto";
import { requireAdmin } from "@/lib/auth/session";
import { AdminShell } from "@/components/dashboard/admin-shell";
import { CreditAdjustForm } from "@/components/dashboard/support-forms";
import { adjustCreditsAction } from "@/modules/admin/actions";
import { getWorkspaceDetail } from "@/modules/admin/service";
import { formatMoney } from "@/modules/billing/plans";

export default async function AdminWorkspace({ params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  const { id } = await params;
  const d = await getWorkspaceDetail(admin, id); // this read is audit-logged
  if (!d) notFound();
  const { workspace: w, billing, balance, ledger, jobs, payments } = d;
  const key = randomUUID(); // one key per page render => a double-submit cannot adjust twice
  return (
    <AdminShell>
      <Link href="/admin/workspaces" className="text-sm font-semibold text-brand">← Workspaces</Link>
      <h1 className="mt-2 font-display text-3xl font-bold text-navy">{w.name}</h1>
      <p className="text-sm text-muted">Owner {w.ownerEmail} · created {w.createdAt.toISOString().slice(0, 10)} · <span className="font-mono">{w.id}</span></p>

      <h2 className="mt-8 font-display text-xl font-semibold text-navy">Subscription</h2>
      <p className="mt-2 text-sm text-muted">
        {billing.plan.name} ({billing.subscription.status}) · provider {billing.subscription.provider}
        {billing.subscription.currentPeriodEnd && ` · period ends ${billing.subscription.currentPeriodEnd.toISOString().slice(0, 10)}`}
        {billing.subscription.cancelAtPeriodEnd && " · cancelling at period end"}
      </p>

      <h2 className="mt-8 font-display text-xl font-semibold text-navy">Credits: {balance}</h2>
      <div className="mt-3 rounded-xl border border-border p-4"><CreditAdjustForm action={adjustCreditsAction.bind(null, w.id, key)} /></div>
      <table className="mt-4 w-full text-sm">
        <thead className="text-left text-muted"><tr><th className="py-1">Date (UTC)</th><th>Type</th><th>Description</th><th className="text-right">Change</th><th className="text-right">Balance</th></tr></thead>
        <tbody>
          {ledger.map((l) => (
            <tr key={l.id} className="border-t border-border">
              <td className="py-1">{l.createdAt.toISOString().slice(0, 16).replace("T", " ")}</td><td>{l.type}</td><td className="text-muted">{l.description}</td>
              <td className="text-right">{l.amount}</td><td className="text-right">{l.balanceAfter}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2 className="mt-8 font-display text-xl font-semibold text-navy">Recent jobs (safe diagnostics)</h2>
      <table className="mt-2 w-full text-sm">
        <thead className="text-left text-muted"><tr><th className="py-1">Created (UTC)</th><th>Type</th><th>Provider</th><th>Status</th><th>Error</th></tr></thead>
        <tbody>
          {jobs.map((j) => (
            <tr key={j.id} className="border-t border-border">
              <td className="py-1">{j.createdAt.toISOString().slice(0, 16).replace("T", " ")}</td><td>{j.jobType}</td><td>{j.providerKey}</td><td>{j.status}</td>
              <td className="text-muted">{j.errorCode ?? ""} {j.safeErrorMessage ?? ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {jobs.length === 0 && <p className="mt-2 text-sm text-muted">No jobs.</p>}

      <h2 className="mt-8 font-display text-xl font-semibold text-navy">Payments</h2>
      <table className="mt-2 w-full text-sm">
        <thead className="text-left text-muted"><tr><th className="py-1">Date (UTC)</th><th>Description</th><th>Provider</th><th>Amount</th><th>Status</th></tr></thead>
        <tbody>
          {payments.map((p) => (
            <tr key={p.id} className="border-t border-border">
              <td className="py-1">{p.createdAt.toISOString().slice(0, 10)}</td><td>{p.description}</td><td>{p.provider}</td>
              <td>{formatMoney(p.amountMinorUnits, p.currency)}</td><td>{p.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {payments.length === 0 && <p className="mt-2 text-sm text-muted">No payments.</p>}
    </AdminShell>
  );
}
