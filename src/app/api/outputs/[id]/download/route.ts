import { z } from "zod";
import { getActorOrNull } from "@/lib/auth/session";
import { readObjectStream } from "@/lib/storage/local";
import { getOutput } from "@/modules/generation/service";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const actor = await getActorOrNull();
  if (!actor) return new Response("Unauthorized", { status: 401 });
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return new Response("Not found", { status: 404 });
  const out = await getOutput(actor, id); // workspace-scoped lookup
  if (!out) return new Response("Not found", { status: 404 });
  return new Response(readObjectStream(out.storageKey), {
    headers: {
      "content-type": out.mimeType,
      "content-length": String(out.sizeBytes),
      "content-disposition": `attachment; filename="${out.originalFilename.replace(/[^\w.\- ]/g, "_")}"`,
      "x-content-type-options": "nosniff",
      "cache-control": "private, no-store",
    },
  });
}
