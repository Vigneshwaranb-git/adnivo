import { z } from "zod";

export const OBJECTIVES = ["awareness", "traffic", "leads", "sales", "app_installs", "engagement"] as const;
export const TONES = ["premium", "playful", "bold", "minimalist", "emotional", "informative"] as const;
export const PLATFORMS = ["instagram", "facebook", "youtube", "website", "other"] as const;
export const ASPECT_RATIOS = ["9:16", "16:9", "1:1", "4:5"] as const;
export const DURATIONS = [15, 30, 60] as const; // preference only; no provider has confirmed supported lengths
export const LANGUAGES = ["English", "Hindi", "Tamil", "Telugu", "Kannada", "Malayalam", "Marathi", "Bengali", "Other"] as const;

const optionalText = (max: number) =>
  z.string().trim().max(max).optional().transform((v) => v || undefined);

export const videoBriefInput = z.object({
  productName: z.string().trim().min(1, "Enter the product or service name").max(120),
  description: z.string().trim().min(1, "Describe the product or service").max(2000),
  differentiators: optionalText(1000),
  audience: z.string().trim().min(1, "Describe your target audience").max(500),
  objective: z.enum(OBJECTIVES, { error: "Choose an objective" }),
  offer: optionalText(300),
  keyMessage: z.string().trim().min(1, "Enter the key message").max(300),
  tone: z.enum(TONES, { error: "Choose a tone" }),
  cta: z.string().trim().min(1, "Enter a call to action").max(100),
  brandVoice: optionalText(500),
  language: z.enum(LANGUAGES, { error: "Choose a language" }),
  platform: z.enum(PLATFORMS, { error: "Choose a platform" }),
  aspectRatio: z.enum(ASPECT_RATIOS, { error: "Choose an aspect ratio" }),
  durationSeconds: z.coerce.number().pipe(z.union([z.literal(15), z.literal(30), z.literal(60)])),
  referenceNotes: optionalText(1000),
  script: optionalText(5000),
  storyboard: optionalText(5000),
});

export type VideoBrief = z.output<typeof videoBriefInput>;

/**
 * Deterministic starter outline built from the brief fields. This is a template, NOT AI output;
 * the UI labels it as such. Users are expected to edit it.
 */
export function buildStarterOutline(b: Omit<VideoBrief, "script" | "storyboard">) {
  const hook = b.offer ? `${b.offer}: ${b.keyMessage}` : b.keyMessage;
  const script = [
    `HOOK (0-${Math.round(b.durationSeconds * 0.2)}s): ${hook}`,
    `PROBLEM/CONTEXT: Speak to ${b.audience}.`,
    `SOLUTION: Introduce ${b.productName}. ${b.description}`,
    b.differentiators ? `PROOF: ${b.differentiators}` : undefined,
    `CALL TO ACTION: ${b.cta}`,
  ]
    .filter(Boolean)
    .join("\n");
  const scenes = b.durationSeconds === 15 ? 3 : b.durationSeconds === 30 ? 4 : 6;
  const per = Math.round(b.durationSeconds / scenes);
  const storyboard = Array.from({ length: scenes }, (_, i) => {
    const label = i === 0 ? "Hook" : i === scenes - 1 ? "Call to action" : i === 1 ? "Product reveal" : "Benefit";
    return `Scene ${i + 1} (${per}s) - ${label}: [describe visual] | Tone: ${b.tone} | Format: ${b.aspectRatio}`;
  }).join("\n");
  return { script, storyboard };
}
