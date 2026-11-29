"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStudioContext } from "@/lib/auth/session";
import { ForbiddenError } from "@/modules/workspaces/permissions";
import type { FormState } from "@/modules/users/actions";
import { deleteOutput } from "./service";

export async function deleteOutputAction(id: string): Promise<FormState> {
  const { actor } = await requireStudioContext();
  try {
    if (!(await deleteOutput(actor, id))) return { error: "Output not found." };
  } catch (e) {
    if (e instanceof ForbiddenError) return { error: e.message };
    console.error("[library] unexpected error", e instanceof Error ? e.name : "unknown");
    return { error: "Something went wrong. Please try again." };
  }
  revalidatePath("/studio/library");
  redirect("/studio/library");
}
