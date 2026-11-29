"use server";
import { revalidatePath } from "next/cache";
import { requireStudioContext } from "@/lib/auth/session";
import { ForbiddenError } from "@/modules/workspaces/permissions";
import { JobError, cancelJob, retryJob, submitVideoJob } from "@/modules/generation/service";
import type { FormState } from "@/modules/users/actions";
import { BriefError, approveBrief, saveVideoBrief } from "./service";
import { videoBriefInput } from "./video-brief";

const FIELDS = [
  "productName", "description", "differentiators", "audience", "objective", "offer", "keyMessage", "tone",
  "cta", "brandVoice", "language", "platform", "aspectRatio", "durationSeconds", "referenceNotes", "script", "storyboard",
] as const;

function toError(e: unknown): FormState {
  if (e instanceof ForbiddenError || e instanceof BriefError || e instanceof JobError) return { error: e.message };
  console.error("[motion] unexpected error", e instanceof Error ? e.name : "unknown");
  return { error: "Something went wrong. Please try again." };
}

export async function saveVideoBriefAction(projectId: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const { actor } = await requireStudioContext();
  const raw: Record<string, FormDataEntryValue | undefined> = {};
  for (const f of FIELDS) raw[f] = fd.get(f) ?? undefined;
  const parsed = videoBriefInput.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] = i.message;
    return { fieldErrors };
  }
  try {
    await saveVideoBrief(actor, projectId, raw as never, { fillOutline: fd.get("intent") === "outline" });
  } catch (e) {
    return toError(e);
  }
  revalidatePath(`/studio/projects/${projectId}/video`);
  return { saved: true };
}

export async function approveBriefAction(projectId: string, briefId: string): Promise<FormState> {
  const { actor } = await requireStudioContext();
  try {
    await approveBrief(actor, briefId);
  } catch (e) {
    return toError(e);
  }
  revalidatePath(`/studio/projects/${projectId}/video`);
  return { saved: true };
}

export async function submitJobAction(projectId: string, briefId: string, key: string): Promise<FormState> {
  const { actor } = await requireStudioContext();
  try {
    await submitVideoJob(actor, briefId, key);
  } catch (e) {
    return toError(e);
  }
  revalidatePath(`/studio/projects/${projectId}/video`);
  return { saved: true };
}

export async function cancelJobAction(projectId: string, jobId: string): Promise<FormState> {
  const { actor } = await requireStudioContext();
  try {
    await cancelJob(actor, jobId);
  } catch (e) {
    return toError(e);
  }
  revalidatePath(`/studio/projects/${projectId}/video`);
  return { saved: true };
}

export async function retryJobAction(projectId: string, jobId: string, key: string): Promise<FormState> {
  const { actor } = await requireStudioContext();
  try {
    await retryJob(actor, jobId, key);
  } catch (e) {
    return toError(e);
  }
  revalidatePath(`/studio/projects/${projectId}/video`);
  return { saved: true };
}
