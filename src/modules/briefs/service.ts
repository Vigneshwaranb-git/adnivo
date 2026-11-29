import "server-only";
import { and, desc, eq, ne } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { ForbiddenError, canWrite, type ActorContext } from "@/modules/workspaces/permissions";
import { getProject } from "@/modules/projects/service";
import { BRIEF_KINDS, type CreativeKind } from "./registry";

const b = schema.creativeBriefs;

export class BriefError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BriefError";
  }
}

export async function listBriefs(ctx: ActorContext, projectId: string, kind: CreativeKind) {
  return db()
    .select()
    .from(b)
    .where(and(eq(b.workspaceId, ctx.workspaceId), eq(b.projectId, projectId), eq(b.creativeType, kind)))
    .orderBy(desc(b.version));
}

export const listVideoBriefs = (ctx: ActorContext, projectId: string) => listBriefs(ctx, projectId, "video");
export const listStaticBriefs = (ctx: ActorContext, projectId: string) => listBriefs(ctx, projectId, "static");

export async function getBrief(ctx: ActorContext, briefId: string) {
  const [row] = await db()
    .select()
    .from(b)
    .where(and(eq(b.id, briefId), eq(b.workspaceId, ctx.workspaceId)))
    .limit(1);
  return row ?? null;
}

/**
 * Saves a brief of the given kind. Edits a draft in place; editing an approved brief creates a new draft
 * version so approved versions stay immutable. With fillStarter, empty template fields are filled in.
 */
export async function saveBrief(
  ctx: ActorContext,
  projectId: string,
  kind: CreativeKind,
  raw: unknown,
  opts: { fillStarter?: boolean } = {},
) {
  if (!canWrite(ctx.role)) throw new ForbiddenError();
  const def = BRIEF_KINDS[kind];
  const project = await getProject(ctx, projectId);
  if (!project) throw new BriefError("Project not found.");
  if (!def.projectTypes.includes(project.type)) {
    throw new BriefError(`${def.label} briefs are not available for ${project.type} projects.`);
  }

  let brief = def.schema.parse(raw);
  if (opts.fillStarter) brief = def.fill(brief);

  return db().transaction(async (tx) => {
    const [latest] = await tx
      .select()
      .from(b)
      .where(and(eq(b.workspaceId, ctx.workspaceId), eq(b.projectId, projectId), eq(b.creativeType, kind)))
      .orderBy(desc(b.version))
      .limit(1)
      .for("update");

    if (latest && latest.status === "draft") {
      const [row] = await tx
        .update(b)
        .set({ briefJson: brief, updatedAt: new Date() })
        .where(and(eq(b.id, latest.id), eq(b.workspaceId, ctx.workspaceId)))
        .returning();
      return row;
    }
    const [row] = await tx
      .insert(b)
      .values({
        projectId,
        workspaceId: ctx.workspaceId,
        creativeType: kind,
        version: (latest?.version ?? 0) + 1,
        briefJson: brief,
        createdBy: ctx.userId,
      })
      .returning();
    await tx.insert(schema.auditLogs).values({
      workspaceId: ctx.workspaceId,
      actorUserId: ctx.userId,
      action: "brief.version_created",
      resourceType: "creative_brief",
      resourceId: row.id,
      metadata: { version: row.version, kind },
    });
    return row;
  });
}

export const saveVideoBrief = (
  ctx: ActorContext,
  projectId: string,
  raw: unknown,
  opts: { fillOutline?: boolean } = {},
) => saveBrief(ctx, projectId, "video", raw, { fillStarter: opts.fillOutline });

export async function approveBrief(ctx: ActorContext, briefId: string) {
  if (!canWrite(ctx.role)) throw new ForbiddenError();
  const brief = await getBrief(ctx, briefId);
  if (!brief) throw new BriefError("Brief not found.");
  if (brief.status !== "draft") throw new BriefError("Only a draft brief can be approved.");
  const def = BRIEF_KINDS[brief.creativeType];
  const parsed = def.schema.safeParse(brief.briefJson);
  if (!parsed.success) throw new BriefError("The brief is incomplete.");
  const problem = def.approvalProblem(parsed.data);
  if (problem) throw new BriefError(problem);

  return db().transaction(async (tx) => {
    await tx
      .update(b)
      .set({ status: "superseded", updatedAt: new Date() })
      .where(
        and(
          eq(b.workspaceId, ctx.workspaceId),
          eq(b.projectId, brief.projectId),
          eq(b.creativeType, brief.creativeType),
          eq(b.status, "approved"),
          ne(b.id, brief.id),
        ),
      );
    const [row] = await tx
      .update(b)
      .set({ status: "approved", approvedBy: ctx.userId, approvedAt: new Date(), updatedAt: new Date() })
      .where(and(eq(b.id, brief.id), eq(b.workspaceId, ctx.workspaceId), eq(b.status, "draft")))
      .returning();
    if (!row) throw new BriefError("The brief changed; refresh and try again.");
    await tx.insert(schema.auditLogs).values({
      workspaceId: ctx.workspaceId,
      actorUserId: ctx.userId,
      action: "brief.approved",
      resourceType: "creative_brief",
      resourceId: row.id,
      metadata: { version: row.version, kind: brief.creativeType },
    });
    return row;
  });
}
