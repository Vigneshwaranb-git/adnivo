"use server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/session";
import { logError } from "@/lib/logging";
import { InsufficientCreditsError } from "@/modules/billing/credits";
import type { FormState } from "@/modules/users/actions";
import { AdminError, adjustWorkspaceCredits, updateSupportRequest } from "./service";

function toError(e: unknown): FormState {
  if (e instanceof AdminError || e instanceof InsufficientCreditsError) return { error: e.message };
  if (e instanceof Error && e.name === "ZodError") {
    const first = (e as unknown as { issues: { message: string }[] }).issues[0]?.message;
    return { error: first ?? "Invalid input." };
  }
  logError("admin.unexpected", e);
  return { error: "Something went wrong. Please try again." };
}

/** `key` is generated when the form renders, so a double-click cannot adjust twice. */
export async function adjustCreditsAction(workspaceId: string, key: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireAdmin(); // re-checked on every call; never trust that the page was admin-only
  if (!/^[\w-]{8,100}$/.test(key)) return { error: "Invalid request key." };
  try {
    await adjustWorkspaceCredits(
      admin,
      workspaceId,
      { amount: fd.get("amount"), reason: fd.get("reason"), confirm: fd.get("confirm") === "on" },
      `admin:${key}`,
    );
  } catch (e) {
    return toError(e);
  }
  revalidatePath(`/admin/workspaces/${workspaceId}`);
  return { saved: true };
}

export async function updateSupportAction(id: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  try {
    await updateSupportRequest(admin, id, { status: fd.get("status"), adminNote: fd.get("adminNote") ?? undefined });
  } catch (e) {
    return toError(e);
  }
  revalidatePath("/admin/support");
  return { saved: true };
}
