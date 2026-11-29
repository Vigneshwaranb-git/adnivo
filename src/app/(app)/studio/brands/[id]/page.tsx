import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStudioContext } from "@/lib/auth/session";
import { BrandKitForm, KitActions, LogoUpload } from "@/components/dashboard/brand-forms";
import { deleteBrandKitAction, setDefaultBrandKitAction, updateBrandKitAction } from "@/modules/brands/actions";
import { getBrandKit } from "@/modules/brands/service";
import { canManage, canWrite } from "@/modules/workspaces/permissions";

export const metadata: Metadata = { title: "Brand kit" };

export default async function BrandKitPage({ params }: { params: Promise<{ id: string }> }) {
  const { actor } = await requireStudioContext();
  const { id } = await params;
  const kit = await getBrandKit(actor, id); // workspace-scoped: other workspaces' ids look like missing ones
  if (!kit) notFound();
  const write = canWrite(actor.role);

  return (
    <div className="max-w-2xl">
      <Link href="/studio/brands" className="text-sm font-semibold text-brand">← Brand kits</Link>
      <h1 className="mt-2 font-display text-3xl font-bold text-navy">{kit.name}</h1>

      <h2 className="mt-8 font-display text-xl font-semibold text-navy">Logo</h2>
      <div className="mt-4 flex flex-wrap items-start gap-6">
        {kit.logoAssetId ? (
          // eslint-disable-next-line @next/next/no-img-element -- private, auth-gated route
          <img src={`/api/assets/${kit.logoAssetId}/download`} alt={`${kit.name} logo`} className="h-24 w-24 rounded-xl border border-border bg-white object-contain" />
        ) : (
          <p className="flex h-24 w-24 items-center justify-center rounded-xl border border-dashed border-border p-2 text-center text-xs text-muted">No logo yet</p>
        )}
        <LogoUpload kitId={kit.id} canWrite={write} />
      </div>

      <h2 className="mt-10 font-display text-xl font-semibold text-navy">Details</h2>
      <div className="mt-4">
        <BrandKitForm
          key={kit.updatedAt.getTime()}
          action={updateBrandKitAction.bind(null, kit.id)}
          submitLabel="Save changes"
          disabled={!write}
          defaults={{
            name: kit.name,
            primaryColour: kit.colourPalette.primary,
            secondaryColour: kit.colourPalette.secondary,
            headingFont: kit.typography.headingFont,
            bodyFont: kit.typography.bodyFont,
            brandVoice: kit.brandVoice,
            brandGuidelines: kit.brandGuidelines,
            defaultCta: kit.defaultCta,
            productDetails: kit.productDetails,
          }}
        />
      </div>

      <h2 className="mt-10 font-display text-xl font-semibold text-navy">Manage</h2>
      <div className="mt-4">
        <KitActions
          isDefault={kit.isDefault}
          canWrite={write}
          canDelete={canManage(actor.role)}
          onDefault={setDefaultBrandKitAction.bind(null, kit.id)}
          onDelete={deleteBrandKitAction.bind(null, kit.id)}
        />
      </div>
    </div>
  );
}
