import { z } from "zod";
import { getActorOrNull } from "@/lib/auth/session";
import { readObjectStream } from "@/lib/storage/local";
import { getAsset } from "@/modules/assets/service";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const actor = await getActorOrNull();
  if (!actor) return new Response("Unauthorized", { status: 401 });
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return new Response("Not found", { status: 404 });
  const asset = await getAsset(actor, id); // workspace-scoped lookup
  if (!asset) return new Response("Not found", { status: 404 });
  // Assets are raster images only (validated on upload), so inline display is safe with nosniff.
  return new Response(readObjectStream(asset.storageKey), {
    headers: {
      "content-type": asset.mimeType,
      "content-length": String(asset.sizeBytes),
      "content-disposition": `inline; filename="${asset.originalFilename.replace(/[^\w.\- ]/g, "_")}"`,
      "x-content-type-options": "nosniff",
      "cache-control": "private, no-store",
    },
  });
}
