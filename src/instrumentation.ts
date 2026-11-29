import type { Instrumentation } from "next";

/**
 * Server-side error hook. Logs a structured, redacted record for every unhandled request error.
 * A hosted error tracker (e.g. Sentry) is NOT connected yet: it needs an account/DSN. Add it here when available.
 */
export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  const { logError } = await import("@/lib/logging");
  logError("request.unhandled", err, {
    path: request.path.split("?")[0], // never log query strings
    method: request.method,
    routeType: context.routeType,
    routePath: context.routePath,
    digest: (err as { digest?: string }).digest,
  });
};
