import { z } from "zod";

export const USE_CASES = ["entrepreneur", "creator", "small_business", "ecommerce", "agency", "team"] as const;
export const CURRENCIES = ["INR", "USD", "EUR", "GBP"] as const;

export const profileInput = z.object({
  displayName: z.string().trim().min(1, "Enter a name").max(80),
  primaryUseCase: z.enum(USE_CASES, { error: "Choose a use case" }),
  industry: z.string().trim().max(80).optional().transform((v) => v || undefined),
  preferredCurrency: z.enum(CURRENCIES),
});

export type ProfileInput = z.infer<typeof profileInput>;
