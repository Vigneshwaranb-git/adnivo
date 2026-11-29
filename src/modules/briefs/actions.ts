"use server";
import { revalidatePath } from "next/cache";
import { requireStudioContext } from "@/lib/auth/session";
import { ForbiddenError } from "@/modules/workspaces/permissions";
import { JobError, cancelJob, retryJob, submitJob } from "@/modules/generation/service";
import type { FormState } from "@/modules/users/actions";
import { BriefError, approveBrief, saveBrief } from "./service";
import { BRIEF_KINDS, type CreativeKind } from "./registry";

const FIELDS: Record<CreativeKind, readonly string[]> = {
  video: [
    "productName", "description", "differentiators", "audience", "objective", "offer", "keyMessage", "tone",
    "cta", "brandVoice", "language", "platform", "aspectRatio", "durationSeconds", "referenceNotes", "script", "storyboard",
  ],
  static: [
    "productName", "description", "audience", "objective", "keyMessage", "headline", "supportingCopy", "cta",
    "primaryColour", "secondaryColour", "typography", "imageDirection", "tone", "layout", "copyStyle", "platform",
    "format", "language", "disclaimers", "referenceNotes",
  ],
};

function revalidateProject(projectId: string) {
  revalidatePath(`/studio/projects/${projectId}/video`);
  revalidatePath(`/studio/projects/${projectId}/static`);
}

function toError(e: unknown): FormState {
  if (e instanceof ForbiddenError || e instanceof BriefError || e instanceof JobError) return { error: e.message };
  console.error("[motion] unexpected error", e instanceof Error ? e.name : "unknown");
  return { error: "Something went wrong. Please try again." };
}

async function saveAction(kind: CreativeKind, projectId: string, fd: FormData): Promise<FormState> {
  const { actor } = await requireStudioContext();
  const raw: Record<string, FormDataEntryValue | undefined> = {};
  for (const f of FIELDS[kind]) raw[f] = fd.get(f) ?? undefined;
  const parsed = BRIEF_KINDS[kind].schema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] = i.message;
    return { fieldErrors };
  }
  try {
    await saveBrief(actor, projectId, kind, raw, { fillStarter: fd.get("intent") === "outline" });
  } catch (e) {
    return toError(e);
  }
  revalidateProject(projectId);
  return { saved: true };
}

export async function saveVideoBriefAction(projectId: string, _prev: FormState, fd: FormData): Promise<FormState> {
  return saveAction("video", projectId, fd);
}

export async function saveStaticBriefAction(projectId: string, _prev: FormState, fd: FormData): Promise<FormState> {
  return saveAction("static", projectId, fd);
}

export async function approveBriefAction(projectId: string, briefId: string): Promise<FormState> {
  const { actor } = await requireStudioContext();
  try {
    await approveBrief(actor, briefId);
  } catch (e) {
    return toError(e);
  }
  revalidateProject(projectId);
  return { saved: true };
}

export async function submitJobAction(projectId: string, briefId: string, key: string): Promise<FormState> {
  const { actor } = await requireStudioContext();
  try {
    await submitJob(actor, briefId, key);
  } catch (e) {
    return toError(e);
  }
  revalidateProject(projectId);
  return { saved: true };
}

export async function cancelJobAction(projectId: string, jobId: string): Promise<FormState> {
  const { actor } = await requireStudioContext();
  try {
    await cancelJob(actor, jobId);
  } catch (e) {
    return toError(e);
  }
  revalidateProject(projectId);
  return { saved: true };
}

export async function retryJobAction(projectId: string, jobId: string, key: string): Promise<FormState> {
  const { actor } = await requireStudioContext();
  try {
    await retryJob(actor, jobId, key);
  } catch (e) {
    return toError(e);
  }
  revalidateProject(projectId);
  return { saved: true };
}
