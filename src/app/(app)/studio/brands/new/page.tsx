import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireStudioContext } from "@/lib/auth/session";
import { BrandKitForm } from "@/components/dashboard/brand-forms";
import { createBrandKitAction } from "@/modules/brands/actions";
import { canWrite } from "@/modules/workspaces/permissions";

export const metadata: Metadata = { title: "New brand kit" };

export default async function NewBrandKitPage() {
  const { actor } = await requireStudioContext();
  if (!canWrite(actor.role)) redirect("/studio/brands");
  return (
    <div className="max-w-xl">
      <h1 className="mt-2 font-display text-3xl font-bold text-navy">New brand kit</h1>
      <p className="mt-2 text-sm text-muted">You can upload the logo after saving.</p>
      <div className="mt-8">
        <BrandKitForm action={createBrandKitAction} submitLabel="Create brand kit" />
      </div>
    </div>
  );
}
