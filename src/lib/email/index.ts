import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { getEnv } from "@/lib/env";

export type Mail = { to: string; subject: string; text: string };

/** True when messages are really delivered (vs. only logged). */
export function emailIsDelivered() {
  return process.env.EMAIL_PROVIDER === "smtp";
}

let transport: Transporter | undefined;

/**
 * Email adapter.
 * - "console": logs the message (including action links) and sends NOTHING. Local development only.
 * - "smtp": delivers through any SMTP server (e.g. a Gmail app password, Brevo, SES SMTP).
 * Failures are logged without message content and rethrown so callers never report a false "sent".
 */
export async function sendMail(mail: Mail): Promise<void> {
  const env = getEnv();
  if (env.EMAIL_PROVIDER === "console") {
    console.info(`[email:console] (not actually sent) to=${mail.to} subject="${mail.subject}"\n${mail.text}`);
    return;
  }
  transport ??= nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
  });
  try {
    await transport.sendMail({ from: env.EMAIL_FROM, to: mail.to, subject: mail.subject, text: mail.text });
  } catch (e) {
    console.error("[email:smtp] delivery failed", e instanceof Error ? e.name : "unknown");
    throw new Error("Email delivery failed");
  }
}
