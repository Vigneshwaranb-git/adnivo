// Sends one test email using the SMTP settings in .env.local, so you can verify delivery.
// Usage: npm run email:test -- you@example.com
import { config } from "dotenv";
import nodemailer from "nodemailer";

config({ path: ".env.local", quiet: true });

async function main() {
  const to = process.argv[2]?.trim();
  if (!to) throw new Error("Usage: npm run email:test -- <recipient email>");
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, EMAIL_FROM } = process.env;
  const missing = Object.entries({ SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, EMAIL_FROM })
    .filter(([, v]) => !v)
    .map(([k]) => k);
  if (missing.length) throw new Error(`Missing in .env.local: ${missing.join(", ")}`);

  const transport = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT),
    secure: Number(SMTP_PORT) === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
  await transport.sendMail({
    from: EMAIL_FROM,
    to,
    subject: "Adnivo test email",
    text: "If you can read this, Adnivo can send email through your SMTP settings.",
  });
  console.log(`Sent a test email to ${to}. Check the inbox (and spam).`);
}

main().catch((e) => {
  console.error("Email test failed:", e instanceof Error ? e.message : "unknown error");
  process.exit(1);
});
