import type { Metadata } from "next";
import { requireStudioContext } from "@/lib/auth/session";
import { ButtonLink } from "@/components/ui/button";
import { ProjectRow } from "@/components/dashboard/project-card";
import { listProjects } from "@/modules/projects/service";
import { listLibrary } from "@/modules/library/service";
import Link from "next/link";
import { canWrite } from "@/modules/workspaces/permissions";

export const metadata: Metadata = { title: "Overview" };

export default async function StudioOverview() {
  const { profile, actor } = await requireStudioContext();
  const recent = (await listProjects(actor, { sort: "updated_desc" })).slice(0, 5);
  const outputs = (await listLibrary(actor, { sort: "newest" })).slice(0, 4);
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
      <h2 className="mt-10 font-display text-xl font-semibold text-navy">Recent creative outputs</h2>
      {outputs.length === 0 ? (
        <p className="mt-3 text-sm text-muted">Finished videos and designs you import will appear here.</p>
      ) : (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {outputs.map((o) => (
            <li key={o.id}>
              <Link href={`/studio/library/${o.id}`} className="block rounded-xl border border-border bg-white p-4 hover:bg-surface">
                <span className="block truncate font-semibold text-navy">{o.originalFilename}</span>
                <span className="block text-xs text-muted">{o.projectName} · {o.outputType === "video" ? "Video" : "Design"}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-10 text-sm text-muted">
        Help &amp; support is not yet available.
      </p>
    </>
  );
}
