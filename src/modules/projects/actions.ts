"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStudioContext } from "@/lib/auth/session";
import { ForbiddenError } from "@/modules/workspaces/permissions";
import { createProjectInput, renameProjectInput } from "./schema";
import * as projects from "./service";
import type { FormState } from "@/modules/users/actions";

function fieldErrors(issues: { path: PropertyKey[]; message: string }[]) {
  const out: Record<string, string> = {};
  for (const i of issues) out[String(i.path[0])] = i.message;
  return out;
}

function toError(e: unknown): FormState {
  if (e instanceof ForbiddenError) return { error: e.message };
  console.error("[projects] unexpected error", e instanceof Error ? e.name : "unknown");
  return { error: "Something went wrong. Please try again." };
}

export async function createProjectAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const { actor } = await requireStudioContext();
  const parsed = createProjectInput.safeParse({
    name: fd.get("name"),
    description: fd.get("description") ?? undefined,
    type: fd.get("type"),
  });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues) };
  let id: string;
  try {
    id = (await projects.createProject(actor, parsed.data)).id;
  } catch (e) {
    return toError(e);
  }
  revalidatePath("/studio/projects");
  redirect(`/studio/projects/${id}`);
}

export async function updateProjectAction(id: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const { actor } = await requireStudioContext();
  const parsed = renameProjectInput.safeParse({ name: fd.get("name"), description: fd.get("description") ?? undefined });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues) };
  try {
    const row = await projects.updateProject(actor, id, parsed.data);
    if (!row) return { error: "Project not found." };
  } catch (e) {
    return toError(e);
  }
  revalidatePath("/studio/projects");
  return { saved: true };
}

export async function archiveProjectAction(id: string, archived: boolean): Promise<FormState> {
  const { actor } = await requireStudioContext();
  try {
    const row = await projects.setArchived(actor, id, archived);
    if (!row) return { error: "Project not found." };
  } catch (e) {
    return toError(e);
  }
  revalidatePath("/studio/projects");
  return { saved: true };
}

export async function deleteProjectAction(id: string): Promise<FormState> {
  const { actor } = await requireStudioContext();
  try {
    const ok = await projects.deleteProject(actor, id);
    if (!ok) return { error: "Project not found." };
  } catch (e) {
    return toError(e);
  }
  revalidatePath("/studio/projects");
  redirect("/studio/projects");
}
