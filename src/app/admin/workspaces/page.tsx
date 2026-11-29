import Link from "next/link";
import { requireAdmin } from "@/lib/auth/session";
import { AdminShell } from "@/components/dashboard/admin-shell";
import { Button } from "@/components/ui/button";
import { searchWorkspaces } from "@/modules/admin/service";

export default async function AdminWorkspaces({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireAdmin();
  const { q } = await searchParams;
  const rows = await searchWorkspaces(q);
  return (
    <AdminShell>
      <h1 className="font-display text-3xl font-bold text-navy">Workspaces</h1>
      <form method="get" role="search" className="mt-4 flex gap-2">
        <label><span className="sr-only">Search</span>
          <input name="q" defaultValue={q} placeholder="Workspace name or owner email" className="w-72 rounded-lg border border-border px-3 py-2 text-sm" />
        </label>
        <Button type="submit" variant="secondary">Search</Button>
      </form>
      <table className="mt-6 w-full text-sm">
        <thead className="text-left text-muted"><tr><th className="py-2">Workspace</th><th>Owner</th><th>Created (UTC)</th></tr></thead>
        <tbody>
          {rows.map((w) => (
            <tr key={w.id} className="border-t border-border">
              <td className="py-2"><Link href={`/admin/workspaces/${w.id}`} className="font-semibold text-brand">{w.name}</Link></td>
              <td>{w.ownerEmail}</td>
              <td>{w.createdAt.toISOString().slice(0, 10)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 && <p className="mt-4 text-sm text-muted">No workspaces found.</p>}
    </AdminShell>
  );
}
