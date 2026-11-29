import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { getAuth } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { getDefaultWorkspace } from "@/modules/workspaces/service";
import type { ActorContext } from "@/modules/workspaces/permissions";

/** Data access layer: the only place server code should read the current session. Not cached on purpose. */
export async function getSessionUser() {
  const h = await headers(); // read request data first so prerender postpones before touching env/db
  const session = await getAuth().api.getSession({ headers: h });
  return session?.user ?? null;
}

export async function requireUser() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

/** Authenticated user + profile + their workspace. Redirects to onboarding until completed. */
export async function requireStudioContext() {
  const user = await requireUser();
  const [profile] = await db().select().from(schema.profiles).where(eq(schema.profiles.userId, user.id)).limit(1);
  if (!profile?.onboardedAt) redirect("/onboarding");
  const workspace = await getDefaultWorkspace(user.id);
  if (!workspace) throw new Error("User has no workspace");
  const actor: ActorContext = { userId: user.id, workspaceId: workspace.id, role: workspace.role };
  return { user, profile, workspace, actor };
}

/** For route handlers: resolves the actor or null (callers return 401 instead of redirecting). */
export async function getActorOrNull(): Promise<ActorContext | null> {
  const user = await getSessionUser();
  if (!user) return null;
  const workspace = await getDefaultWorkspace(user.id);
  return workspace ? { userId: user.id, workspaceId: workspace.id, role: workspace.role } : null;
}
