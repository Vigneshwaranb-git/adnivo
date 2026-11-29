import Link from "next/link";
import { requireAdmin } from "@/lib/auth/session";
import { AdminShell } from "@/components/dashboard/admin-shell";
import { SupportUpdateForm } from "@/components/dashboard/support-forms";
import { updateSupportAction } from "@/modules/admin/actions";
import { listSupport } from "@/modules/admin/service";
import { CATEGORY_LABEL } from "@/modules/support/service";

const FILTERS = ["open", "in_progress", "resolved"] as const;

export default async function AdminSupport({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdmin();
  const { status } = await searchParams;
  const filter = FILTERS.find((s) => s === status);
  const rows = await listSupport(filter);
  return (
    <AdminShell>
      <h1 className="font-display text-3xl font-bold text-navy">Support requests</h1>
      <nav aria-label="Status filter" className="mt-4 flex gap-3 text-sm">
        <Link href="/admin/support" className={!filter ? "font-semibold text-brand" : "text-muted"}>All</Link>
        {FILTERS.map((s) => <Link key={s} href={`/admin/support?status=${s}`} className={filter === s ? "font-semibold text-brand" : "text-muted"}>{s.replace("_", " ")}</Link>)}
      </nav>
      {rows.length === 0 ? (
        <p className="mt-6 text-sm text-muted">No requests.</p>
      ) : (
        <ul className="mt-6 space-y-3">
          {rows.map((r) => (
            <li key={r.id} className="rounded-xl border border-border p-4">
              <p className="font-semibold text-navy">{r.subject}</p>
              <p className="text-xs text-muted">
                {CATEGORY_LABEL[r.category]} · {r.userEmail} · {r.createdAt.toISOString().slice(0, 16).replace("T", " ")} UTC ·{" "}
                <Link href={`/admin/workspaces/${r.workspaceId}`} className="text-brand">workspace</Link>
              </p>
              {r.category === "data_deletion" && <p className="mt-1 text-xs font-semibold text-red-700">Data deletion request: verify identity before acting.</p>}
              <p className="mt-2 whitespace-pre-wrap text-sm text-muted">{r.message}</p>
              <SupportUpdateForm action={updateSupportAction.bind(null, r.id)} status={r.status} note={r.adminNote} />
            </li>
          ))}
        </ul>
      )}
    </AdminShell>
  );
}
