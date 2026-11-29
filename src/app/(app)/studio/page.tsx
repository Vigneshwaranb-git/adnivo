import type { Metadata } from "next";
import { requireStudioContext } from "@/lib/auth/session";
import { ButtonLink } from "@/components/ui/button";
import { ProjectRow } from "@/components/dashboard/project-card";
import { listProjects } from "@/modules/projects/service";
import { canWrite } from "@/modules/workspaces/permissions";

export const metadata: Metadata = { title: "Overview" };

export default async function StudioOverview() {
  const { profile, actor } = await requireStudioContext();
  const recent = (await listProjects(actor, { sort: "updated_desc" })).slice(0, 5);
  return (
    <>
      <h1 className="mt-2 font-display text-3xl font-bold text-navy">Welcome, {profile.displayName}</h1>
      {canWrite(actor.role) && (
        <div className="mt-6 flex flex-wrap gap-3">
          <ButtonLink href="/studio/projects/new?type=video">New video project</ButtonLink>
          <ButtonLink href="/studio/projects/new?type=static" variant="secondary">New static project</ButtonLink>
        </div>
      )}
      <h2 className="mt-10 font-display text-xl font-semibold text-navy">Recent projects</h2>
      {recent.length === 0 ? (
        <p className="mt-3 text-sm text-muted">No projects yet. Create one to get started.</p>
      ) : (
        <ul className="mt-4 space-y-2">{recent.map((p) => <ProjectRow key={p.id} p={p} />)}</ul>
      )}
      <p className="mt-10 text-sm text-muted">
        Brand kits, the creative library, usage and billing are planned for later phases and are not yet available.
      </p>
    </>
  );
}
