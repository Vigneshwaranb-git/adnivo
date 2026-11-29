import type { Metadata } from "next";
import Link from "next/link";
import { requireStudioContext } from "@/lib/auth/session";
import { ButtonLink } from "@/components/ui/button";
import { getEntitlements } from "@/modules/billing/subscriptions";
import { listBrandKits } from "@/modules/brands/service";
import { canWrite } from "@/modules/workspaces/permissions";

export const metadata: Metadata = { title: "Brand kits" };

export default async function BrandsPage() {
  const { actor } = await requireStudioContext();
  const [kits, ent] = await Promise.all([listBrandKits(actor), getEntitlements(actor.workspaceId)]);
  const atLimit = kits.length >= ent.maxBrandKits;
  return (
    <>
      <div className="mt-2 flex items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-bold text-navy">Brand kits</h1>
        {canWrite(actor.role) && !atLimit && <ButtonLink href="/studio/brands/new">New brand kit</ButtonLink>}
      </div>
      <p className="mt-2 text-sm text-muted">
        {kits.length} of {ent.maxBrandKits} brand kit{ent.maxBrandKits === 1 ? "" : "s"} used on your plan.
        {atLimit && " Upgrade your plan to add more."} The default kit pre-fills new briefs.
      </p>
      {kits.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-border p-10 text-center">
          <h2 className="font-display text-lg font-semibold text-navy">No brand kits yet</h2>
          <p className="mt-1 text-sm text-muted">Save your logo, colours, fonts and voice once and reuse them in every brief.</p>
          {canWrite(actor.role) && <ButtonLink href="/studio/brands/new" className="mt-4">Create your first brand kit</ButtonLink>}
        </div>
      ) : (
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {kits.map((kit) => (
            <li key={kit.id}>
              <Link href={`/studio/brands/${kit.id}`} className="flex items-center gap-4 rounded-xl border border-border bg-white p-4 hover:bg-surface">
                {kit.logoAssetId ? (
                  // eslint-disable-next-line @next/next/no-img-element -- private, auth-gated route
                  <img src={`/api/assets/${kit.logoAssetId}/download`} alt={`${kit.name} logo`} className="h-14 w-14 rounded-lg border border-border bg-white object-contain" />
                ) : (
                  <span aria-hidden="true" className="flex h-14 w-14 items-center justify-center rounded-lg bg-brand-soft font-display text-xl font-bold text-navy">{kit.name.slice(0, 1).toUpperCase()}</span>
                )}
                <span className="min-w-0">
                  <span className="block truncate font-semibold text-navy">{kit.name}</span>
                  <span className="mt-1 flex items-center gap-1">
                    {[kit.colourPalette.primary, kit.colourPalette.secondary].filter(Boolean).map((c) => (
                      <span key={c} aria-label={`Colour ${c}`} className="inline-block h-4 w-4 rounded-full border border-border" style={{ background: c }} />
                    ))}
                    {kit.isDefault && <span className="ml-1 rounded-full bg-brand-soft px-2 py-0.5 text-xs font-semibold text-navy">Default</span>}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
