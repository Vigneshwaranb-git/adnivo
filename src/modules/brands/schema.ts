import { z } from "zod";

const optionalText = (max: number) => z.string().trim().max(max).optional().transform((v) => v || undefined);
const hex = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, "Use a hex colour like #5B46F0")
  .optional()
  .or(z.literal("").transform(() => undefined));

export const brandKitInput = z.object({
  name: z.string().trim().min(1, "Enter a name for this brand kit").max(80),
  primaryColour: hex,
  secondaryColour: hex,
  headingFont: optionalText(60),
  bodyFont: optionalText(60),
  brandVoice: optionalText(500),
  brandGuidelines: optionalText(2000),
  defaultCta: optionalText(60),
  productDetails: optionalText(2000),
});

export type BrandKitInput = z.input<typeof brandKitInput>;
export const brandKitId = z.uuid();
