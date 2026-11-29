import type { Metadata } from "next";
import { requireStudioContext } from "@/lib/auth/session";
import { ButtonLink } from "@/components/ui/button";
import { Button } from "@/components/ui/button";
import { ProjectRow } from "@/components/dashboard/project-card";
import { listProjectsInput } from "@/modules/projects/schema";
import { listProjects } from "@/modules/projects/service";
import { STATUS_LABEL, TYPE_LABEL } from "@/modules/projects/labels";
import { canWrite } from "@/modules/workspaces/permissions";

export const metadata: Metadata = { title: "Projects" };

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;

export default async function ProjectsPage({ searchParams }: { searchParams: SP }) {
  const { actor } = await requireStudioContext();
  const sp = await searchParams;
  // Invalid filter values fall back to defaults instead of erroring.
  const parsed = listProjectsInput.safeParse({
    q: one(sp.q),
    type: one(sp.type),
    status: one(sp.status),
    sort: one(sp.sort),
    includeArchived: one(sp.archived) === "1",
  });
  const filters = parsed.success ? parsed.data : listProjectsInput.parse({});
  const rows = await listProjects(actor, filters);
  const filtered = Boolean(filters.q || filters.type || filters.status || filters.includeArchived);

  const sel = "rounded-lg border border-border bg-white px-3 py-2 text-sm";
  return (
    <>
      <div className="mt-2 flex items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-bold text-navy">Projects</h1>
        {canWrite(actor.role) && <ButtonLink href="/studio/projects/new">New project</ButtonLink>}
      </div>

      <form method="get" role="search" className="mt-6 flex flex-wrap items-end gap-2">
        <label className="text-sm">
          <span className="sr-only">Search projects</span>
          <input name="q" defaultValue={filters.q} placeholder="Search projects" className={`${sel} w-56`} />
        </label>
        <label className="text-sm">
          <span className="sr-only">Type</span>
          <select name="type" defaultValue={filters.type ?? ""} className={sel}>
            <option value="">All types</option>
            {Object.entries(TYPE_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        <label className="text-sm">
          <span className="sr-only">Status</span>
          <select name="status" defaultValue={filters.status ?? ""} className={sel}>
            <option value="">Any active status</option>
            {Object.entries(STATUS_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        <label className="text-sm">
          <span className="sr-only">Sort</span>
          <select name="sort" defaultValue={filters.sort} className={sel}>
            <option value="updated_desc">Recently updated</option>
            <option value="created_desc">Newest</option>
            <option value="name_asc">Name A–Z</option>
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm text-muted">
          <input type="checkbox" name="archived" value="1" defaultChecked={filters.includeArchived} /> Include archived
        </label>
        <Button type="submit" variant="secondary">Apply</Button>
        {filtered && <ButtonLink href="/studio/projects" variant="ghost">Clear</ButtonLink>}
      </form>

      {rows.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-border p-10 text-center">
          <h2 className="font-display text-lg font-semibold text-navy">
            {filtered ? "No projects match your filters" : "No projects yet"}
          </h2>
          <p className="mt-1 text-sm text-muted">
            {filtered ? "Try different search terms or clear the filters." : "Create a project to start organising your ads."}
          </p>
          {!filtered && canWrite(actor.role) && (
            <ButtonLink href="/studio/projects/new" className="mt-4">Create your first project</ButtonLink>
          )}
        </div>
      ) : (
        <ul className="mt-6 space-y-2">{rows.map((p) => <ProjectRow key={p.id} p={p} />)}</ul>
      )}
    </>
  );
}
