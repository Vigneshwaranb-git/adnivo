import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { completeOnboarding } from "@/modules/users/actions";
import { ProfileForm } from "@/components/forms/profile-form";

export const metadata: Metadata = { title: "Welcome to Adnivo" };

export default async function OnboardingPage() {
  const user = await requireUser();
  const [profile] = await db().select().from(schema.profiles).where(eq(schema.profiles.userId, user.id)).limit(1);
  if (profile?.onboardedAt) redirect("/studio");
  return (
    <main className="mx-auto max-w-lg px-4 py-12">
      <h1 className="font-display text-3xl font-bold text-navy">Let&apos;s set up your workspace</h1>
      <p className="mt-2 text-muted">Only what we need to personalise Adnivo. Brand details can wait.</p>
      <div className="mt-8">
        <ProfileForm
          action={completeOnboarding}
          submitLabel="Continue to Studio"
          defaults={{
            displayName: profile?.displayName ?? user.name,
            primaryUseCase: profile?.primaryUseCase,
            industry: profile?.industry,
            preferredCurrency: profile?.preferredCurrency ?? "INR",
          }}
        />
      </div>
    </main>
  );
}
