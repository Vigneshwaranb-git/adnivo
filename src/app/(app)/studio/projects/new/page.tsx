import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireStudioContext } from "@/lib/auth/session";
import { ProjectForm } from "@/components/dashboard/project-forms";
import { createProjectAction } from "@/modules/projects/actions";
import { PROJECT_TYPES } from "@/modules/projects/schema";
import { canWrite } from "@/modules/workspaces/permissions";

export const metadata: Metadata = { title: "New project" };

export default async function NewProjectPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const { actor } = await requireStudioContext();
  if (!canWrite(actor.role)) redirect("/studio/projects");
  const { type } = await searchParams;
  const preset = PROJECT_TYPES.find((t) => t === type);
  return (
    <div className="max-w-xl">
      <h1 className="mt-2 font-display text-3xl font-bold text-navy">New project</h1>
      <div className="mt-8">
        <ProjectForm action={createProjectAction} submitLabel="Create project" showType defaults={{ type: preset }} />
      </div>
    </div>
  );
}
