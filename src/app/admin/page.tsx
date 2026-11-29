import Link from "next/link";
import { requireAdmin } from "@/lib/auth/session";
import { AdminShell } from "@/components/dashboard/admin-shell";
import { overviewCounts } from "@/modules/admin/service";
import { getPaymentProvider } from "@/modules/billing/payment/sandbox";

export default async function AdminHome() {
  await requireAdmin();
  const c = await overviewCounts();
  const provider = getPaymentProvider();
  const cards: [string, number, string][] = [
    ["Workspaces", c.workspaces, "/admin/workspaces"],
    ["Open support requests", c.openSupport, "/admin/support"],
    ["Failed jobs (all time)", c.failedJobs, "/admin/workspaces"],
  ];
  return (
    <AdminShell>
      <h1 className="font-display text-3xl font-bold text-navy">Admin overview</h1>
      <ul className="mt-6 grid gap-4 sm:grid-cols-3">
        {cards.map(([label, n, href]) => (
          <li key={label}>
            <Link href={href} className="block rounded-2xl border border-border p-5 hover:bg-surface">
              <span className="block font-display text-4xl font-bold text-brand">{n}</span>
              <span className="text-sm text-muted">{label}</span>
            </Link>
          </li>
        ))}
      </ul>
      <h2 className="mt-10 font-display text-xl font-semibold text-navy">Provider and configuration status</h2>
      <ul className="mt-3 space-y-1 text-sm text-muted">
        <li>Video and design providers: manual handoff only (no automated generation).</li>
        <li>Payments: {provider ? "sandbox provider (no real money)" : "none configured"}.</li>
        <li>Email: {process.env.EMAIL_PROVIDER === "smtp" ? "SMTP configured" : "console only (no real email sent)"}.</li>
        <li>Error tracking: structured logs only; no hosted tracker connected.</li>
      </ul>
      <p className="mt-6 text-xs text-muted">Provider secrets are never shown here.</p>
    </AdminShell>
  );
}
