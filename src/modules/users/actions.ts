"use server";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db, schema } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { profileInput } from "./schema";

export type FormState = { error?: string; fieldErrors?: Record<string, string>; saved?: boolean };

async function save(formData: FormData, markOnboarded: boolean): Promise<FormState> {
  const user = await requireUser(); // identity always comes from the session, never from the form
  const parsed = profileInput.safeParse({
    displayName: formData.get("displayName"),
    primaryUseCase: formData.get("primaryUseCase"),
    industry: formData.get("industry") ?? undefined,
    preferredCurrency: formData.get("preferredCurrency"),
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] = i.message;
    return { fieldErrors };
  }
  const v = parsed.data;
  await db()
    .update(schema.profiles)
    .set({
      displayName: v.displayName,
      primaryUseCase: v.primaryUseCase,
      industry: v.industry ?? null,
      preferredCurrency: v.preferredCurrency,
      updatedAt: new Date(),
      ...(markOnboarded ? { onboardedAt: new Date() } : {}),
    })
    .where(eq(schema.profiles.userId, user.id));
  return { saved: true };
}

export async function completeOnboarding(_prev: FormState, formData: FormData): Promise<FormState> {
  const res = await save(formData, true);
  if (res.saved) redirect("/studio");
  return res;
}

export async function updateProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  return save(formData, false);
}
