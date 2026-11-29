"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStudioContext } from "@/lib/auth/session";
import { ForbiddenError } from "@/modules/workspaces/permissions";
import { LimitError } from "@/modules/billing/subscriptions";
import type { FormState } from "@/modules/users/actions";
import { brandKitInput } from "./schema";
import * as brands from "./service";

const FIELDS = [
  "name", "primaryColour", "secondaryColour", "headingFont", "bodyFont",
  "brandVoice", "brandGuidelines", "defaultCta", "productDetails",
] as const;

function read(fd: FormData) {
  const raw: Record<string, FormDataEntryValue | undefined> = {};
  for (const f of FIELDS) raw[f] = fd.get(f) ?? undefined;
  return raw;
}

function toError(e: unknown): FormState {
  if (e instanceof ForbiddenError || e instanceof LimitError || e instanceof brands.BrandError) return { error: e.message };
  console.error("[brands] unexpected error", e instanceof Error ? e.name : "unknown");
  return { error: "Something went wrong. Please try again." };
}

export async function createBrandKitAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const { actor } = await requireStudioContext();
  const raw = read(fd);
  const parsed = brandKitInput.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] = i.message;
    return { fieldErrors };
  }
  let id: string;
  try {
    id = (await brands.createBrandKit(actor, raw as never)).id;
  } catch (e) {
    return toError(e);
  }
  revalidatePath("/studio/brands");
  redirect(`/studio/brands/${id}`);
}

export async function updateBrandKitAction(id: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const { actor } = await requireStudioContext();
  const raw = read(fd);
  const parsed = brandKitInput.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] = i.message;
    return { fieldErrors };
  }
  try {
    if (!(await brands.updateBrandKit(actor, id, raw as never))) return { error: "Brand kit not found." };
  } catch (e) {
    return toError(e);
  }
  revalidatePath("/studio/brands");
  return { saved: true };
}

export async function setDefaultBrandKitAction(id: string): Promise<FormState> {
  const { actor } = await requireStudioContext();
  try {
    if (!(await brands.setDefaultBrandKit(actor, id))) return { error: "Brand kit not found." };
  } catch (e) {
    return toError(e);
  }
  revalidatePath("/studio/brands");
  return { saved: true };
}

export async function deleteBrandKitAction(id: string): Promise<FormState> {
  const { actor } = await requireStudioContext();
  try {
    if (!(await brands.deleteBrandKit(actor, id))) return { error: "Brand kit not found." };
  } catch (e) {
    return toError(e);
  }
  revalidatePath("/studio/brands");
  redirect("/studio/brands");
}
