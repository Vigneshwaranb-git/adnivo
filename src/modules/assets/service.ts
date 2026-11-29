import "server-only";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { deleteObject, putObject } from "@/lib/storage/local";
import { safeDisplayName, sniffImage } from "@/lib/storage/sniff";
import { ForbiddenError, canWrite, type ActorContext } from "@/modules/workspaces/permissions";

export const MAX_LOGO_BYTES = 5 * 1024 * 1024;

export class AssetError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AssetError";
  }
}

/** Store a logo image (PNG/JPG/WebP only; SVG is refused because it can carry scripts). */
export async function saveLogoAsset(ctx: ActorContext, file: { name: string; data: Buffer }) {
  if (!canWrite(ctx.role)) throw new ForbiddenError();
  if (file.data.length === 0) throw new AssetError("The file is empty.");
  if (file.data.length > MAX_LOGO_BYTES) throw new AssetError("The logo is larger than 5 MB.");
  const kind = sniffImage(file.data.subarray(0, 16));
  if (!kind) throw new AssetError("Unsupported file. Upload a PNG, JPG or WebP image.");

  const stored = await putObject(ctx.workspaceId, kind.ext, file.data);
  try {
    const [row] = await db()
      .insert(schema.assets)
      .values({
        workspaceId: ctx.workspaceId,
        uploadedBy: ctx.userId,
        storageKey: stored.key,
        originalFilename: safeDisplayName(file.name, kind.ext),
        mimeType: kind.mime,
        sizeBytes: file.data.length,
        checksum: stored.checksum,
        assetType: "logo",
      })
      .returning();
    return row;
  } catch (e) {
    await deleteObject(stored.key);
    throw e;
  }
}

export async function getAsset(ctx: ActorContext, assetId: string) {
  const [row] = await db()
    .select()
    .from(schema.assets)
    .where(and(eq(schema.assets.id, assetId), eq(schema.assets.workspaceId, ctx.workspaceId)))
    .limit(1);
  return row ?? null;
}

export async function deleteAsset(ctx: ActorContext, assetId: string) {
  if (!canWrite(ctx.role)) throw new ForbiddenError();
  const [row] = await db()
    .delete(schema.assets)
    .where(and(eq(schema.assets.id, assetId), eq(schema.assets.workspaceId, ctx.workspaceId)))
    .returning({ key: schema.assets.storageKey });
  if (row) await deleteObject(row.key);
  return Boolean(row);
}
