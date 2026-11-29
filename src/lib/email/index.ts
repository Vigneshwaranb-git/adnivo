import "server-only";
import { getEnv } from "@/lib/env";

export type Mail = { to: string; subject: string; text: string };

/**
 * Email provider adapter. Only the local "console" adapter exists: it writes the message
 * (including action links) to the server log and sends NOTHING. Blocked in production by env validation.
 */
export async function sendMail(mail: Mail): Promise<void> {
  const { EMAIL_PROVIDER } = getEnv();
  if (EMAIL_PROVIDER === "console") {
    console.info(`[email:console] (not actually sent) to=${mail.to} subject="${mail.subject}"\n${mail.text}`);
    return;
  }
  throw new Error("No email provider configured");
}
