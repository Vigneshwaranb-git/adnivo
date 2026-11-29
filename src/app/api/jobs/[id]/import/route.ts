import { NextResponse } from "next/server";
import { getActorOrNull } from "@/lib/auth/session";
import { isSameOrigin } from "@/lib/http/same-origin";
import { MAX_VIDEO_BYTES } from "@/lib/storage/sniff";
import { JobError, importVideo } from "@/modules/generation/service";
import { ForbiddenError } from "@/modules/workspaces/permissions";
import { revalidatePath } from "next/cache";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!isSameOrigin(req)) return NextResponse.json({ error: "Bad origin" }, { status: 403 });
  const actor = await getActorOrNull();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > MAX_VIDEO_BYTES + 1024 * 1024) return NextResponse.json({ error: "The file is larger than 100 MB." }, { status: 413 });

  const { id } = await params;
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Choose a video file." }, { status: 400 });

  try {
    const out = await importVideo(actor, id, { name: file.name, data: Buffer.from(await file.arrayBuffer()) });
    revalidatePath("/studio/projects");
    return NextResponse.json({ outputId: out.id });
  } catch (e) {
    if (e instanceof ForbiddenError) return NextResponse.json({ error: e.message }, { status: 403 });
    if (e instanceof JobError) return NextResponse.json({ error: e.message }, { status: 400 });
    console.error("[import] unexpected error", e instanceof Error ? e.name : "unknown");
    return NextResponse.json({ error: "Upload failed. Please try again." }, { status: 500 });
  }
}
