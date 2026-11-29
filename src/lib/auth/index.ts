import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { getEnv } from "@/lib/env";
import { db, schema } from "@/lib/db";
import { sendMail } from "@/lib/email";
import { provisionUser } from "@/modules/workspaces/service";

function build() {
  const env = getEnv();
  return betterAuth({
    appName: "Adnivo",
    baseURL: env.NEXT_PUBLIC_APP_URL,
    secret: env.AUTH_SECRET,
    database: drizzleAdapter(db(), { provider: "pg", schema }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 10,
      maxPasswordLength: 128,
      requireEmailVerification: true,
      resetPasswordTokenExpiresIn: 60 * 60,
      sendResetPassword: async ({ user, url }) => {
        await sendMail({
          to: user.email,
          subject: "Reset your Adnivo password",
          text: `Use this link to reset your password (valid for 1 hour):\n${url}\nIf you did not request this, ignore this email.`,
        });
      },
    },
    emailVerification: {
      sendOnSignUp: true,
      autoSignInAfterVerification: true,
      sendVerificationEmail: async ({ user, url }) => {
        await sendMail({
          to: user.email,
          subject: "Verify your Adnivo email",
          text: `Welcome to Adnivo. Verify your email:\n${url}`,
        });
      },
    },
    session: { expiresIn: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24 },
    rateLimit: { enabled: true, window: 60, max: 60, customRules: { "/sign-in/email": { window: 60, max: 5 }, "/sign-up/email": { window: 60, max: 5 }, "/request-password-reset": { window: 60, max: 3 } } },
    databaseHooks: {
      user: {
        create: {
          after: async (u) => {
            await provisionUser({ userId: u.id, displayName: u.name });
          },
        },
      },
    },
    // Plain-http localhost (local Docker) needs non-Secure cookies; https deployments keep Secure.
    advanced: { useSecureCookies: env.NEXT_PUBLIC_APP_URL.startsWith("https://") },
    plugins: [nextCookies()],
  });
}

let instance: ReturnType<typeof build> | undefined;
export function getAuth() {
  return (instance ??= build());
}
