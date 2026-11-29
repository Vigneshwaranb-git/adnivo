import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { getEnv } from "@/lib/env";
import { InvalidSignatureError, type PaymentEvent, type PaymentProvider } from "./types";

/**
 * SANDBOX payment provider. No money moves and no third-party service is contacted. It mimics a real
 * provider's contract (hosted checkout + signed webhooks) so the rest of the billing code is exercised
 * honestly. It must never be enabled in production.
 */
const secret = () => `${getEnv().AUTH_SECRET}:sandbox-webhook`;

export function signSandboxBody(rawBody: string) {
  return createHmac("sha256", secret()).update(rawBody).digest("hex");
}

const eventSchema = z.discriminatedUnion("type", [
  z.object({ id: z.string().min(1), type: z.literal("checkout.completed"), data: z.object({ sessionId: z.uuid(), paymentId: z.string().min(1) }) }),
  z.object({ id: z.string().min(1), type: z.literal("payment.failed"), data: z.object({ workspaceId: z.uuid(), paymentId: z.string().min(1), sessionId: z.uuid().optional() }) }),
  z.object({ id: z.string().min(1), type: z.literal("invoice.paid"), data: z.object({ workspaceId: z.uuid(), paymentId: z.string().min(1) }) }),
  z.object({ id: z.string().min(1), type: z.literal("subscription.canceled"), data: z.object({ workspaceId: z.uuid() }) }),
]);

export const sandboxProvider: PaymentProvider = {
  key: "sandbox",
  isSandbox: true,
  async createCheckout({ sessionId }) {
    return { redirectUrl: `/studio/billing/checkout/${sessionId}` };
  },
  verifyAndParseWebhook(rawBody, signature) {
    if (!signature) throw new InvalidSignatureError();
    const expected = Buffer.from(signSandboxBody(rawBody), "hex");
    let given: Buffer;
    try {
      given = Buffer.from(signature, "hex");
    } catch {
      throw new InvalidSignatureError();
    }
    if (given.length !== expected.length || !timingSafeEqual(given, expected)) throw new InvalidSignatureError();
    let json: unknown;
    try {
      json = JSON.parse(rawBody);
    } catch {
      throw new InvalidSignatureError();
    }
    return eventSchema.parse(json) as PaymentEvent;
  },
};

/** The sandbox is available outside production, or in a production-mode build only when APP_ENV=local. */
export function getPaymentProvider(): PaymentProvider | null {
  const env = getEnv();
  if (env.PAYMENT_PROVIDER !== "sandbox") return null;
  if (env.NODE_ENV === "production" && env.APP_ENV !== "local") return null;
  return sandboxProvider;
}
