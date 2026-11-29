import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStudioContext } from "@/lib/auth/session";
import { ProjectDangerZone, ProjectForm } from "@/components/dashboard/project-forms";
import { archiveProjectAction, deleteProjectAction, updateProjectAction } from "@/modules/projects/actions";
import { STATUS_LABEL, TYPE_LABEL } from "@/modules/projects/labels";
import { getProject } from "@/modules/projects/service";
import { canManage, canWrite } from "@/modules/workspaces/permissions";

export const metadata: Metadata = { title: "Project" };

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { actor } = await requireStudioContext();
  const { id } = await params;
  // Scoped by workspace: another workspace's project id is indistinguishable from a missing one.
  const project = await getProject(actor, id);
  if (!project) notFound();
  const archived = project.status === "archived";

  return (
    <div className="max-w-2xl">
      <Link href="/studio/projects" className="text-sm font-semibold text-brand">← Projects</Link>
      <h1 className="mt-2 font-display text-3xl font-bold text-navy">{project.name}</h1>
      <p className="mt-1 text-sm text-muted">
        {TYPE_LABEL[project.type]} · {STATUS_LABEL[project.status]}
      </p>

      <div className="mt-6">
        <div className="flex flex-wrap gap-3">
          {project.type !== "static" && (
            <Link href={`/studio/projects/${project.id}/video`} className="inline-block rounded-lg bg-brand px-5 py-3 text-sm font-semibold text-white hover:bg-brand-hover">
              Open video brief
            </Link>
          )}
          {project.type !== "video" && (
            <Link href={`/studio/projects/${project.id}/static`} className="inline-block rounded-lg bg-brand px-5 py-3 text-sm font-semibold text-white hover:bg-brand-hover">
              Open static brief
            </Link>
          )}
        </div>
      </div>

      <h2 className="mt-10 font-display text-xl font-semibold text-navy">Details</h2>
      <div className="mt-4">
        <ProjectForm
          action={updateProjectAction.bind(null, project.id)}
          submitLabel="Save changes"
          defaults={{ name: project.name, description: project.description }}
          disabled={!canWrite(actor.role)}
        />
      </div>

      <h2 className="mt-10 font-display text-xl font-semibold text-navy">Manage</h2>
      <div className="mt-4">
        <ProjectDangerZone
          archived={archived}
          canWrite={canWrite(actor.role)}
          canDelete={canManage(actor.role)}
          onArchive={archiveProjectAction.bind(null, project.id, !archived)}
          onDelete={deleteProjectAction.bind(null, project.id)}
        />
      </div>
    </div>
  );
}
