export type PaymentEvent =
  | { id: string; type: "checkout.completed"; data: { sessionId: string; paymentId: string } }
  | { id: string; type: "payment.failed"; data: { workspaceId: string; paymentId: string; sessionId?: string } }
  | { id: string; type: "invoice.paid"; data: { workspaceId: string; paymentId: string } }
  | { id: string; type: "subscription.canceled"; data: { workspaceId: string } };

export class InvalidSignatureError extends Error {
  constructor() {
    super("Invalid webhook signature");
    this.name = "InvalidSignatureError";
  }
}

export interface PaymentProvider {
  readonly key: string;
  /** True for fake providers. UI must show a sandbox banner and never imply real money moved. */
  readonly isSandbox: boolean;
  createCheckout(input: { sessionId: string }): Promise<{ redirectUrl: string }>;
  /** Verify the provider signature over the RAW body, then parse. Must throw InvalidSignatureError on mismatch. */
  verifyAndParseWebhook(rawBody: string, signature: string | null): PaymentEvent;
}
