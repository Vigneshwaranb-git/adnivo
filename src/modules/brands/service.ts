import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { ForbiddenError, canManage, canWrite, type ActorContext } from "@/modules/workspaces/permissions";
import { assertCanCreateBrandKit } from "@/modules/billing/subscriptions";
import { deleteAsset, saveLogoAsset } from "@/modules/assets/service";
import { brandKitId, brandKitInput, type BrandKitInput } from "./schema";

const k = schema.brandKits;

export class BrandError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BrandError";
  }
}

async function audit(ctx: ActorContext, action: string, id: string) {
  await db().insert(schema.auditLogs).values({
    workspaceId: ctx.workspaceId,
    actorUserId: ctx.userId,
    action,
    resourceType: "brand_kit",
    resourceId: id,
  });
}

function toColumns(v: ReturnType<typeof brandKitInput.parse>) {
  return {
    name: v.name,
    colourPalette: { primary: v.primaryColour, secondary: v.secondaryColour },
    typography: { headingFont: v.headingFont, bodyFont: v.bodyFont },
    brandVoice: v.brandVoice ?? null,
    brandGuidelines: v.brandGuidelines ?? null,
    defaultCta: v.defaultCta ?? null,
    productDetails: v.productDetails ?? null,
  };
}

export async function listBrandKits(ctx: ActorContext) {
  return db().select().from(k).where(eq(k.workspaceId, ctx.workspaceId)).orderBy(asc(k.createdAt));
}

export async function getBrandKit(ctx: ActorContext, id: string) {
  if (!brandKitId.safeParse(id).success) return null;
  const [row] = await db().select().from(k).where(and(eq(k.id, id), eq(k.workspaceId, ctx.workspaceId))).limit(1);
  return row ?? null;
}

export async function getDefaultBrandKit(ctx: ActorContext) {
  const [row] = await db()
    .select()
    .from(k)
    .where(and(eq(k.workspaceId, ctx.workspaceId), eq(k.isDefault, true)))
    .limit(1);
  return row ?? null;
}

export async function createBrandKit(ctx: ActorContext, raw: BrandKitInput) {
  if (!canWrite(ctx.role)) throw new ForbiddenError();
  const v = brandKitInput.parse(raw);
  await assertCanCreateBrandKit(ctx.workspaceId); // plan entitlement, enforced server-side
  const existing = await listBrandKits(ctx);
  const [row] = await db()
    .insert(k)
    .values({ ...toColumns(v), workspaceId: ctx.workspaceId, createdBy: ctx.userId, isDefault: existing.length === 0 })
    .returning();
  await audit(ctx, "brand_kit.created", row.id);
  return row;
}

export async function updateBrandKit(ctx: ActorContext, id: string, raw: BrandKitInput) {
  if (!canWrite(ctx.role)) throw new ForbiddenError();
  const v = brandKitInput.parse(raw);
  const [row] = await db()
    .update(k)
    .set({ ...toColumns(v), updatedAt: new Date() })
    .where(and(eq(k.id, brandKitId.parse(id)), eq(k.workspaceId, ctx.workspaceId)))
    .returning();
  if (row) await audit(ctx, "brand_kit.updated", id);
  return row ?? null;
}

export async function setDefaultBrandKit(ctx: ActorContext, id: string) {
  if (!canWrite(ctx.role)) throw new ForbiddenError();
  const kit = await getBrandKit(ctx, id);
  if (!kit) return null;
  await db().transaction(async (tx) => {
    // Unset first so the partial unique index (one default per workspace) is never violated.
    await tx.update(k).set({ isDefault: false }).where(and(eq(k.workspaceId, ctx.workspaceId), eq(k.isDefault, true)));
    await tx
      .update(k)
      .set({ isDefault: true, updatedAt: new Date() })
      .where(and(eq(k.id, kit.id), eq(k.workspaceId, ctx.workspaceId)));
  });
  await audit(ctx, "brand_kit.default_set", kit.id);
  return kit.id;
}

export async function deleteBrandKit(ctx: ActorContext, id: string) {
  if (!canManage(ctx.role)) throw new ForbiddenError("Only owners and admins can delete brand kits.");
  const kit = await getBrandKit(ctx, id);
  if (!kit) return false;
  await db().delete(k).where(and(eq(k.id, kit.id), eq(k.workspaceId, ctx.workspaceId)));
  if (kit.logoAssetId) await deleteAsset(ctx, kit.logoAssetId);
  // If the default was removed, promote the oldest remaining kit so a default always exists.
  if (kit.isDefault) {
    const [next] = await listBrandKits(ctx);
    if (next) await setDefaultBrandKit(ctx, next.id);
  }
  await audit(ctx, "brand_kit.deleted", kit.id);
  return true;
}

/** Replace the kit's logo; the previous logo file is removed. */
export async function setBrandLogo(ctx: ActorContext, id: string, file: { name: string; data: Buffer }) {
  if (!canWrite(ctx.role)) throw new ForbiddenError();
  const kit = await getBrandKit(ctx, id);
  if (!kit) throw new BrandError("Brand kit not found.");
  const asset = await saveLogoAsset(ctx, file);
  await db()
    .update(k)
    .set({ logoAssetId: asset.id, updatedAt: new Date() })
    .where(and(eq(k.id, kit.id), eq(k.workspaceId, ctx.workspaceId)));
  if (kit.logoAssetId) await deleteAsset(ctx, kit.logoAssetId);
  await audit(ctx, "brand_kit.logo_changed", kit.id);
  return asset;
}

type Kit = typeof schema.brandKits.$inferSelect;

/** Starting values for a NEW brief, taken from a brand kit. The user can change everything. */
export function briefDefaultsFromKit(kit: Kit | null, kind: "video" | "static"): Record<string, string> {
  if (!kit) return {};
  const out: Record<string, string> = {};
  if (kit.defaultCta) out.cta = kit.defaultCta;
  if (kind === "video") {
    if (kit.brandVoice) out.brandVoice = kit.brandVoice;
  } else {
    if (kit.colourPalette.primary) out.primaryColour = kit.colourPalette.primary;
    if (kit.colourPalette.secondary) out.secondaryColour = kit.colourPalette.secondary;
    const fonts = [kit.typography.headingFont, kit.typography.bodyFont].filter(Boolean).join(" / ");
    if (fonts) out.typography = fonts;
  }
  return out;
}
