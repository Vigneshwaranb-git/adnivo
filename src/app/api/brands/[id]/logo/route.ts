import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getActorOrNull } from "@/lib/auth/session";
import { isSameOrigin } from "@/lib/http/same-origin";
import { AssetError, MAX_LOGO_BYTES } from "@/modules/assets/service";
import { BrandError, setBrandLogo } from "@/modules/brands/service";
import { ForbiddenError } from "@/modules/workspaces/permissions";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!isSameOrigin(req)) return NextResponse.json({ error: "Bad origin" }, { status: 403 });
  const actor = await getActorOrNull();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > MAX_LOGO_BYTES + 1024 * 1024) return NextResponse.json({ error: "The logo is larger than 5 MB." }, { status: 413 });

  const { id } = await params;
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Choose an image file." }, { status: 400 });

  try {
    const asset = await setBrandLogo(actor, id, { name: file.name, data: Buffer.from(await file.arrayBuffer()) });
    revalidatePath("/studio/brands");
    return NextResponse.json({ assetId: asset.id });
  } catch (e) {
    if (e instanceof ForbiddenError) return NextResponse.json({ error: e.message }, { status: 403 });
    if (e instanceof AssetError || e instanceof BrandError) return NextResponse.json({ error: e.message }, { status: 400 });
    console.error("[logo] unexpected error", e instanceof Error ? e.name : "unknown");
    return NextResponse.json({ error: "Upload failed. Please try again." }, { status: 500 });
  }
}
