import { z } from "zod";
import { LANGUAGES, OBJECTIVES, PLATFORMS, TONES } from "./video-brief";

export const FORMATS = {
  instagram_square: { label: "Instagram square", width: 1080, height: 1080 },
  instagram_portrait: { label: "Instagram portrait (4:5)", width: 1080, height: 1350 },
  story: { label: "Story / Reel cover (9:16)", width: 1080, height: 1920 },
  facebook_feed: { label: "Facebook feed landscape", width: 1200, height: 628 },
  youtube_thumbnail: { label: "YouTube thumbnail", width: 1280, height: 720 },
} as const;
export const FORMAT_KEYS = Object.keys(FORMATS) as (keyof typeof FORMATS)[];
export const LAYOUTS = ["image_led", "text_led", "split", "minimal", "offer_burst"] as const;
export const COPY_STYLES = ["short_punchy", "benefit_led", "story_led", "formal"] as const;

const optionalText = (max: number) => z.string().trim().max(max).optional().transform((v) => v || undefined);
const hex = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, "Use a hex colour like #5B46F0")
  .optional()
  .or(z.literal("").transform(() => undefined));

export const staticBriefInput = z.object({
  productName: z.string().trim().min(1, "Enter the product or service").max(120),
  description: z.string().trim().min(1, "Describe the product or service").max(2000),
  audience: z.string().trim().min(1, "Describe your target audience").max(500),
  objective: z.enum(OBJECTIVES, { error: "Choose a campaign goal" }),
  keyMessage: z.string().trim().min(1, "Enter the key message").max(300),
  headline: z.string().trim().min(1, "Enter a headline").max(100),
  supportingCopy: optionalText(300),
  cta: z.string().trim().min(1, "Enter a call to action").max(60),
  primaryColour: hex,
  secondaryColour: hex,
  typography: optionalText(200),
  imageDirection: optionalText(500),
  tone: z.enum(TONES, { error: "Choose a tone" }),
  layout: z.enum(LAYOUTS, { error: "Choose a layout direction" }),
  copyStyle: z.enum(COPY_STYLES, { error: "Choose a copy style" }),
  platform: z.enum(PLATFORMS, { error: "Choose a platform" }),
  format: z.enum(FORMAT_KEYS as [keyof typeof FORMATS, ...(keyof typeof FORMATS)[]], { error: "Choose a format" }),
  language: z.enum(LANGUAGES, { error: "Choose a language" }),
  disclaimers: optionalText(500),
  referenceNotes: optionalText(1000),
});

export type StaticBrief = z.output<typeof staticBriefInput>;

/** Deterministic copy suggestions from the brief. A fill-in template, NOT AI output. */
export function buildStarterCopy(b: Pick<StaticBrief, "keyMessage" | "description" | "cta" | "copyStyle">) {
  const first = b.description.split(/(?<=[.!?])\s/)[0]?.slice(0, 140) ?? b.description.slice(0, 140);
  const headline = b.keyMessage.slice(0, 100);
  const supportingCopy = b.copyStyle === "short_punchy" ? first.slice(0, 80) : first;
  return { headline, supportingCopy, cta: b.cta };
}
