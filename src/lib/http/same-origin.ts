import "server-only";
import { getEnv } from "@/lib/env";

/** CSRF guard for cookie-authenticated mutating route handlers: require a matching Origin header. */
export function isSameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  return origin !== null && origin === new URL(getEnv().NEXT_PUBLIC_APP_URL).origin;
}
