import "server-only";
import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  NEXT_PUBLIC_APP_URL: z.url(),
  DATABASE_URL: z.string().min(1),
  AUTH_SECRET: z.string().min(32, "AUTH_SECRET must be at least 32 characters"),
  EMAIL_PROVIDER: z.enum(["console", "smtp"]).default("console"),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  EMAIL_FROM: z.string().optional(),
  EMAIL_API_KEY: z.string().optional(),
  PAYMENT_PROVIDER: z.enum(["none", "sandbox"]).default("none"),
  APP_ENV: z.enum(["local", "staging", "production"]).optional(),
  /** Comma-separated emails allowed into /admin (must also be verified). Empty = admin area disabled. */
  ADMIN_EMAILS: z.string().optional(),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
});

export type Env = z.infer<typeof schema>;

let cached: Env | undefined;

/** Validated server env. Throws a safe message listing variable names only (never values). */
export function getEnv(): Env {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const names = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`Invalid or missing environment variables: ${names}. See .env.example.`);
  }
  if (process.env.NEXT_PHASE !== "phase-production-build" && parsed.data.NODE_ENV === "production" && parsed.data.APP_ENV !== "local" && parsed.data.EMAIL_PROVIDER === "console") {
    throw new Error("EMAIL_PROVIDER=console is only allowed in production builds when APP_ENV=local (local Docker).");
  }
  if (parsed.data.EMAIL_PROVIDER === "smtp") {
    const missing = (["SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASS", "EMAIL_FROM"] as const).filter((k) => !parsed.data[k]);
    if (missing.length) throw new Error(`EMAIL_PROVIDER=smtp requires: ${missing.join(", ")}.`);
  }
  cached = parsed.data;
  return cached;
}
