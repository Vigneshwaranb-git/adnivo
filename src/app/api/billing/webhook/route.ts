import { NextResponse } from "next/server";
import { getPaymentProvider } from "@/modules/billing/payment/sandbox";
import { InvalidSignatureError } from "@/modules/billing/payment/types";
import { handleWebhook } from "@/modules/billing/webhook";

export async function POST(req: Request) {
  const provider = getPaymentProvider();
  if (!provider) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const raw = await req.text(); // signature is computed over the raw body
  try {
    const res = await handleWebhook(provider, raw, req.headers.get("x-adnivo-signature"));
    return NextResponse.json(res);
  } catch (e) {
    if (e instanceof InvalidSignatureError) return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
    if (e instanceof Error && e.name === "ZodError") return NextResponse.json({ error: "Invalid event" }, { status: 400 });
    return NextResponse.json({ error: "Processing failed" }, { status: 500 }); // provider will retry
  }
}
