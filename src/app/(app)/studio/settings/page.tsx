import type { Metadata } from "next";
import { requireStudioContext } from "@/lib/auth/session";
import { updateProfile } from "@/modules/users/actions";
import { ProfileForm } from "@/components/forms/profile-form";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { user, profile } = await requireStudioContext();
  return (
    <div className="max-w-lg">
      <h1 className="mt-2 font-display text-3xl font-bold text-navy">Settings</h1>
      <p className="mt-2 text-sm text-muted">Signed in as {user.email}</p>
      <div className="mt-8">
        <ProfileForm
          action={updateProfile}
          submitLabel="Save changes"
          defaults={{
            displayName: profile.displayName,
            primaryUseCase: profile.primaryUseCase,
            industry: profile.industry,
            preferredCurrency: profile.preferredCurrency,
          }}
        />
      </div>
    </div>
  );
}
