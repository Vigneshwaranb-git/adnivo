import "server-only";
import { and, desc, eq, ne } from "drizzle-orm";
import type { z } from "zod";
import { db, schema } from "@/lib/db";
import { ForbiddenError, canWrite, type ActorContext } from "@/modules/workspaces/permissions";
import { getProject } from "@/modules/projects/service";
import { buildStarterOutline, videoBriefInput, type VideoBrief } from "./video-brief";

const b = schema.creativeBriefs;

export class BriefError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BriefError";
  }
}

export async function listVideoBriefs(ctx: ActorContext, projectId: string) {
  return db()
    .select()
    .from(b)
    .where(and(eq(b.workspaceId, ctx.workspaceId), eq(b.projectId, projectId), eq(b.creativeType, "video")))
    .orderBy(desc(b.version));
}

export async function getBrief(ctx: ActorContext, briefId: string) {
  const [row] = await db()
    .select()
    .from(b)
    .where(and(eq(b.id, briefId), eq(b.workspaceId, ctx.workspaceId)))
    .limit(1);
  return row ?? null;
}

/**
 * Saves the video brief. Edits a draft in place; editing an approved brief creates a new draft version so
 * approved versions stay immutable. With fillOutline, empty script/storyboard are filled from the starter template.
 */
export async function saveVideoBrief(
  ctx: ActorContext,
  projectId: string,
  raw: z.input<typeof videoBriefInput>,
  opts: { fillOutline?: boolean } = {},
) {
  if (!canWrite(ctx.role)) throw new ForbiddenError();
  const project = await getProject(ctx, projectId);
  if (!project) throw new BriefError("Project not found.");
  if (project.type === "static") throw new BriefError("Video briefs are only available for video and campaign projects.");

  let brief: VideoBrief = videoBriefInput.parse(raw);
  if (opts.fillOutline) {
    const outline = buildStarterOutline(brief);
    brief = { ...brief, script: brief.script ?? outline.script, storyboard: brief.storyboard ?? outline.storyboard };
  }

  return db().transaction(async (tx) => {
    const [latest] = await tx
      .select()
      .from(b)
      .where(and(eq(b.workspaceId, ctx.workspaceId), eq(b.projectId, projectId), eq(b.creativeType, "video")))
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
        creativeType: "video",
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
      metadata: { version: row.version },
    });
    return row;
  });
}

export async function approveBrief(ctx: ActorContext, briefId: string) {
  if (!canWrite(ctx.role)) throw new ForbiddenError();
  const brief = await getBrief(ctx, briefId);
  if (!brief) throw new BriefError("Brief not found.");
  if (brief.status !== "draft") throw new BriefError("Only a draft brief can be approved.");
  const parsed = videoBriefInput.safeParse(brief.briefJson);
  if (!parsed.success) throw new BriefError("The brief is incomplete.");
  if (!parsed.data.script || !parsed.data.storyboard) {
    throw new BriefError("Add a script and storyboard before approving.");
  }

  return db().transaction(async (tx) => {
    await tx
      .update(b)
      .set({ status: "superseded", updatedAt: new Date() })
      .where(
        and(
          eq(b.workspaceId, ctx.workspaceId),
          eq(b.projectId, brief.projectId),
          eq(b.creativeType, "video"),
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
      metadata: { version: row.version },
    });
    return row;
  });
}
