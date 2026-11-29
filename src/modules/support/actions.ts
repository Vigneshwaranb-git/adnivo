"use server";
import { revalidatePath } from "next/cache";
import { requireStudioContext } from "@/lib/auth/session";
import { logError } from "@/lib/logging";
import type { FormState } from "@/modules/users/actions";
import { SupportError, createSupportRequest, supportInput } from "./service";

export async function createSupportAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const { actor } = await requireStudioContext();
  const raw = { subject: fd.get("subject"), category: fd.get("category"), message: fd.get("message") };
  const parsed = supportInput.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] = i.message;
    return { fieldErrors };
  }
  try {
    await createSupportRequest(actor, parsed.data);
  } catch (e) {
    if (e instanceof SupportError) return { error: e.message };
    logError("support.unexpected", e);
    return { error: "Something went wrong. Please try again." };
  }
  revalidatePath("/studio/support");
  return { saved: true };
}
