import "server-only";
import { and, asc, desc, eq, gte, ilike, or } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/lib/db";
import { deleteObject } from "@/lib/storage/local";
import { ForbiddenError, canManage, canWrite, type ActorContext } from "@/modules/workspaces/permissions";

const o = schema.creativeOutputs;
const p = schema.projects;

export const libraryFilters = z.object({
  q: z.string().trim().max(100).optional(),
  projectId: z.uuid().optional(),
  type: z.enum(["video", "static"]).optional(),
  range: z.enum(["all", "7d", "30d"]).default("all"),
  sort: z.enum(["newest", "oldest", "name"]).default("newest"),
});
export type LibraryFilters = z.infer<typeof libraryFilters>;

const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);
const DAY = 24 * 60 * 60 * 1000;

const columns = {
  id: o.id,
  outputType: o.outputType,
  sourceType: o.sourceType,
  originalFilename: o.originalFilename,
  mimeType: o.mimeType,
  sizeBytes: o.sizeBytes,
  createdAt: o.createdAt,
  createdBy: o.createdBy,
  metadata: o.metadata,
  projectId: o.projectId,
  projectName: p.name,
  projectType: p.type,
};

export async function listLibrary(ctx: ActorContext, raw: Partial<LibraryFilters> = {}) {
  const f = libraryFilters.parse(raw);
  const conds = [eq(o.workspaceId, ctx.workspaceId)];
  if (f.q) {
    const like = `%${escapeLike(f.q)}%`;
    conds.push(or(ilike(o.originalFilename, like), ilike(p.name, like))!);
  }
  if (f.projectId) conds.push(eq(o.projectId, f.projectId));
  if (f.type) conds.push(eq(o.outputType, f.type));
  if (f.range !== "all") conds.push(gte(o.createdAt, new Date(Date.now() - (f.range === "7d" ? 7 : 30) * DAY)));
  const order = f.sort === "oldest" ? asc(o.createdAt) : f.sort === "name" ? asc(o.originalFilename) : desc(o.createdAt);
  return db()
    .select(columns)
    .from(o)
    // Join is workspace-scoped on both sides, so a project from another workspace can never leak in.
    .innerJoin(p, and(eq(p.id, o.projectId), eq(p.workspaceId, ctx.workspaceId)))
    .where(and(...conds))
    .orderBy(order)
    .limit(200);
}

export async function getLibraryItem(ctx: ActorContext, id: string) {
  if (!z.uuid().safeParse(id).success) return null;
  const [row] = await db()
    .select({ ...columns, jobId: o.generationJobId })
    .from(o)
    .innerJoin(p, and(eq(p.id, o.projectId), eq(p.workspaceId, ctx.workspaceId)))
    .where(and(eq(o.id, id), eq(o.workspaceId, ctx.workspaceId)))
    .limit(1);
  if (!row) return null;
  let providerKey: string | null = null;
  if (row.jobId) {
    const [job] = await db()
      .select({ providerKey: schema.generationJobs.providerKey })
      .from(schema.generationJobs)
      .where(and(eq(schema.generationJobs.id, row.jobId), eq(schema.generationJobs.workspaceId, ctx.workspaceId)));
    providerKey = job?.providerKey ?? null;
  }
  return { ...row, providerKey };
}

/** Owners/admins can delete any output; editors only the ones they created; viewers none. */
export function canDeleteOutput(ctx: ActorContext, createdBy: string) {
  return canManage(ctx.role) || (canWrite(ctx.role) && createdBy === ctx.userId);
}

export async function deleteOutput(ctx: ActorContext, id: string) {
  const [row] = await db()
    .select({ id: o.id, createdBy: o.createdBy, storageKey: o.storageKey })
    .from(o)
    .where(and(eq(o.id, id), eq(o.workspaceId, ctx.workspaceId)))
    .limit(1);
  if (!row) return false;
  if (!canDeleteOutput(ctx, row.createdBy)) throw new ForbiddenError("You can only delete outputs you created.");
  await db().delete(o).where(and(eq(o.id, row.id), eq(o.workspaceId, ctx.workspaceId)));
  await deleteObject(row.storageKey);
  await db().insert(schema.auditLogs).values({
    workspaceId: ctx.workspaceId,
    actorUserId: ctx.userId,
    action: "output.deleted",
    resourceType: "creative_output",
    resourceId: row.id,
  });
  return true;
}
