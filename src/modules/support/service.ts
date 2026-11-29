import "server-only";
import { and, desc, eq, gte, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/lib/db";
import { ForbiddenError, type ActorContext } from "@/modules/workspaces/permissions";

export const CATEGORIES = ["general", "billing", "bug", "data_deletion"] as const;
export const CATEGORY_LABEL: Record<(typeof CATEGORIES)[number], string> = {
  general: "General question",
  billing: "Billing",
  bug: "Report a problem",
  data_deletion: "Delete my account or data",
};

export const supportInput = z.object({
  subject: z.string().trim().min(3, "Enter a short subject").max(120),
  category: z.enum(CATEGORIES, { error: "Choose a category" }),
  message: z.string().trim().min(10, "Please describe your request").max(4000),
});
export type SupportInput = z.input<typeof supportInput>;

const MAX_PER_DAY = 10;

export class SupportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SupportError";
  }
}

export async function createSupportRequest(ctx: ActorContext, raw: SupportInput) {
  // Every role, including viewers, may ask for help. Identity and workspace come from the session.
  const v = supportInput.parse(raw);
  const [{ n }] = await db()
    .select({ n: sql<number>`count(*)::int` })
    .from(schema.supportRequests)
    .where(and(eq(schema.supportRequests.userId, ctx.userId), gte(schema.supportRequests.createdAt, new Date(Date.now() - 24 * 60 * 60 * 1000))));
  if (n >= MAX_PER_DAY) throw new SupportError("You have reached today's limit of support requests. Please try again tomorrow.");
  const [row] = await db()
    .insert(schema.supportRequests)
    .values({ workspaceId: ctx.workspaceId, userId: ctx.userId, subject: v.subject, category: v.category, message: v.message })
    .returning();
  await db().insert(schema.auditLogs).values({
    workspaceId: ctx.workspaceId,
    actorUserId: ctx.userId,
    action: "support.created",
    resourceType: "support_request",
    resourceId: row.id,
    metadata: { category: v.category },
  });
  return row;
}

/** The requester's own requests. The internal admin note is deliberately NOT selected. */
export async function listMySupportRequests(ctx: ActorContext) {
  const t = schema.supportRequests;
  return db()
    .select({ id: t.id, subject: t.subject, category: t.category, message: t.message, status: t.status, createdAt: t.createdAt, updatedAt: t.updatedAt })
    .from(t)
    .where(and(eq(t.workspaceId, ctx.workspaceId), eq(t.userId, ctx.userId)))
    .orderBy(desc(t.createdAt))
    .limit(50);
}

export { ForbiddenError };
