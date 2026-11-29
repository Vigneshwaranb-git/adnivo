import "server-only";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { ensureBilling } from "@/modules/billing/subscriptions";

/** Create profile + personal workspace + owner membership atomically for a new user. */
export async function provisionUser(input: { userId: string; displayName: string }) {
  return db().transaction(async (tx) => {
    await tx
      .insert(schema.profiles)
      .values({ userId: input.userId, displayName: input.displayName })
      .onConflictDoNothing();
    const [ws] = await tx
      .insert(schema.workspaces)
      .values({ name: `${input.displayName}'s workspace`, ownerUserId: input.userId, type: "personal" })
      .returning({ id: schema.workspaces.id });
    await tx
      .insert(schema.workspaceMembers)
      .values({ workspaceId: ws.id, userId: input.userId, role: "owner", status: "active" });
    await tx.insert(schema.auditLogs).values({
      workspaceId: ws.id,
      actorUserId: input.userId,
      action: "workspace.created",
      resourceType: "workspace",
      resourceId: ws.id,
    });
    return ws.id;
  }).then(async (id) => {
    await ensureBilling(id); // Free subscription + credit account + trial grant (idempotent)
    return id;
  });
}

/** Active workspace membership for a user. Every workspace-scoped query must go through a check like this. */
export async function getMembership(userId: string, workspaceId: string) {
  const [m] = await db()
    .select()
    .from(schema.workspaceMembers)
    .where(
      and(
        eq(schema.workspaceMembers.userId, userId),
        eq(schema.workspaceMembers.workspaceId, workspaceId),
        eq(schema.workspaceMembers.status, "active"),
      ),
    )
    .limit(1);
  return m ?? null;
}

export async function getDefaultWorkspace(userId: string) {
  const [row] = await db()
    .select({ id: schema.workspaces.id, name: schema.workspaces.name, role: schema.workspaceMembers.role })
    .from(schema.workspaceMembers)
    .innerJoin(schema.workspaces, eq(schema.workspaces.id, schema.workspaceMembers.workspaceId))
    .where(and(eq(schema.workspaceMembers.userId, userId), eq(schema.workspaceMembers.status, "active")))
    .orderBy(schema.workspaces.createdAt)
    .limit(1);
  return row ?? null;
}
