import "server-only";
import type { z } from "zod";
import { and, asc, desc, eq, ilike, ne, or, sql } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { assertCanCreateProject } from "@/modules/billing/subscriptions";
import { ForbiddenError, canManage, canWrite, type ActorContext } from "@/modules/workspaces/permissions";
import {
  createProjectInput,
  listProjectsInput,
  projectId,
  renameProjectInput,
  type CreateProjectInput,
  type ListProjectsInput,
} from "./schema";

const p = schema.projects;

/** Escape LIKE wildcards so user search text is matched literally. */
const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

async function audit(ctx: ActorContext, action: string, id: string, metadata?: Record<string, unknown>) {
  await db().insert(schema.auditLogs).values({
    workspaceId: ctx.workspaceId,
    actorUserId: ctx.userId,
    action,
    resourceType: "project",
    resourceId: id,
    metadata,
  });
}

export async function listProjects(ctx: ActorContext, raw: Partial<ListProjectsInput> = {}) {
  const f = listProjectsInput.parse(raw);
  const conds = [eq(p.workspaceId, ctx.workspaceId)];
  if (f.q) {
    const like = `%${escapeLike(f.q)}%`;
    conds.push(or(ilike(p.name, like), ilike(p.description, like))!);
  }
  if (f.type) conds.push(eq(p.type, f.type));
  if (f.status) conds.push(eq(p.status, f.status));
  else if (!f.includeArchived) conds.push(ne(p.status, "archived"));
  const order =
    f.sort === "name_asc" ? asc(p.name) : f.sort === "created_desc" ? desc(p.createdAt) : desc(p.updatedAt);
  return db().select().from(p).where(and(...conds)).orderBy(order).limit(200);
}

export async function getProject(ctx: ActorContext, id: string) {
  if (!projectId.safeParse(id).success) return null;
  const [row] = await db()
    .select()
    .from(p)
    .where(and(eq(p.id, id), eq(p.workspaceId, ctx.workspaceId)))
    .limit(1);
  return row ?? null;
}

export async function createProject(ctx: ActorContext, raw: CreateProjectInput) {
  if (!canWrite(ctx.role)) throw new ForbiddenError();
  const v = createProjectInput.parse(raw);
  await assertCanCreateProject(ctx.workspaceId); // plan entitlement, enforced server-side
  const [row] = await db()
    .insert(p)
    .values({ workspaceId: ctx.workspaceId, createdBy: ctx.userId, name: v.name, description: v.description, type: v.type })
    .returning();
  await audit(ctx, "project.created", row.id, { type: v.type });
  return row;
}

export async function updateProject(ctx: ActorContext, id: string, raw: z.input<typeof renameProjectInput>) {
  if (!canWrite(ctx.role)) throw new ForbiddenError();
  const v = renameProjectInput.parse(raw);
  const [row] = await db()
    .update(p)
    .set({ name: v.name, description: v.description ?? null, updatedAt: new Date() })
    .where(and(eq(p.id, projectId.parse(id)), eq(p.workspaceId, ctx.workspaceId)))
    .returning();
  if (row) await audit(ctx, "project.updated", id);
  return row ?? null;
}

export async function setArchived(ctx: ActorContext, id: string, archived: boolean) {
  if (!canWrite(ctx.role)) throw new ForbiddenError();
  const [row] = await db()
    .update(p)
    .set(
      archived
        ? { status: "archived", archivedAt: new Date(), updatedAt: new Date() }
        : { status: "draft", archivedAt: null, updatedAt: new Date() },
    )
    .where(and(eq(p.id, projectId.parse(id)), eq(p.workspaceId, ctx.workspaceId)))
    .returning();
  if (row) await audit(ctx, archived ? "project.archived" : "project.unarchived", id);
  return row ?? null;
}

export async function deleteProject(ctx: ActorContext, id: string) {
  if (!canManage(ctx.role)) throw new ForbiddenError("Only owners and admins can delete projects.");
  const [row] = await db()
    .delete(p)
    .where(and(eq(p.id, projectId.parse(id)), eq(p.workspaceId, ctx.workspaceId)))
    .returning({ id: p.id });
  if (row) await audit(ctx, "project.deleted", id);
  return Boolean(row);
}

export async function countByWorkspace(ctx: ActorContext) {
  const [r] = await db()
    .select({ n: sql<number>`count(*)::int` })
    .from(p)
    .where(and(eq(p.workspaceId, ctx.workspaceId), ne(p.status, "archived")));
  return r?.n ?? 0;
}
