import "server-only";
import { desc, eq, ilike, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/lib/db";
import { adjustCredits, getBalance, listLedger } from "@/modules/billing/credits";
import { getBillingState } from "@/modules/billing/subscriptions";
import type { AdminContext } from "./auth";

const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

export class AdminError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AdminError";
  }
}

/** Every sensitive admin read or write leaves an audit record naming the admin. */
async function audit(admin: AdminContext, action: string, workspaceId: string | null, resourceType: string, resourceId: string, metadata?: Record<string, unknown>) {
  await db().insert(schema.auditLogs).values({ workspaceId, actorUserId: admin.userId, action, resourceType, resourceId, metadata });
}

export async function overviewCounts() {
  const count = async (q: Promise<{ n: number }[]>) => (await q)[0]?.n ?? 0;
  const [workspaces, openSupport, failedJobs] = await Promise.all([
    count(db().select({ n: sql<number>`count(*)::int` }).from(schema.workspaces)),
    count(db().select({ n: sql<number>`count(*)::int` }).from(schema.supportRequests).where(eq(schema.supportRequests.status, "open"))),
    count(db().select({ n: sql<number>`count(*)::int` }).from(schema.generationJobs).where(eq(schema.generationJobs.status, "failed"))),
  ]);
  return { workspaces, openSupport, failedJobs };
}

export async function searchWorkspaces(q?: string) {
  const w = schema.workspaces;
  const base = db()
    .select({ id: w.id, name: w.name, createdAt: w.createdAt, ownerEmail: schema.user.email })
    .from(w)
    .innerJoin(schema.user, eq(schema.user.id, w.ownerUserId));
  const term = q?.trim();
  const rows = term
    ? await base.where(or(ilike(w.name, `%${escapeLike(term)}%`), ilike(schema.user.email, `%${escapeLike(term)}%`))).orderBy(desc(w.createdAt)).limit(50)
    : await base.orderBy(desc(w.createdAt)).limit(50);
  return rows;
}

export async function getWorkspaceDetail(admin: AdminContext, workspaceId: string) {
  if (!z.uuid().safeParse(workspaceId).success) return null;
  const [ws] = await db()
    .select({ id: schema.workspaces.id, name: schema.workspaces.name, createdAt: schema.workspaces.createdAt, ownerEmail: schema.user.email })
    .from(schema.workspaces)
    .innerJoin(schema.user, eq(schema.user.id, schema.workspaces.ownerUserId))
    .where(eq(schema.workspaces.id, workspaceId));
  if (!ws) return null;
  await audit(admin, "admin.workspace_viewed", ws.id, "workspace", ws.id);

  const [billing, balance, ledger, jobs, payments] = await Promise.all([
    getBillingState(ws.id),
    getBalance(ws.id),
    listLedger(ws.id, 30),
    // Safe diagnostics only: status and codes, never briefs, provider payloads or file contents.
    db()
      .select({
        id: schema.generationJobs.id, jobType: schema.generationJobs.jobType, status: schema.generationJobs.status,
        providerKey: schema.generationJobs.providerKey, errorCode: schema.generationJobs.errorCode,
        safeErrorMessage: schema.generationJobs.safeErrorMessage, createdAt: schema.generationJobs.createdAt,
      })
      .from(schema.generationJobs)
      .where(eq(schema.generationJobs.workspaceId, ws.id))
      .orderBy(desc(schema.generationJobs.createdAt))
      .limit(20),
    db().select().from(schema.payments).where(eq(schema.payments.workspaceId, ws.id)).orderBy(desc(schema.payments.createdAt)).limit(20),
  ]);
  return { workspace: ws, billing, balance, ledger, jobs, payments };
}

export const adjustmentInput = z.object({
  amount: z.coerce.number().int("Whole credits only").refine((n) => n !== 0, "Amount cannot be zero").refine((n) => Math.abs(n) <= 100000, "Amount is too large"),
  reason: z.string().trim().min(5, "Give a reason (at least 5 characters)").max(200),
  confirm: z.literal(true, { error: "Tick the box to confirm" }),
});

/** Audited manual credit adjustment. Requires explicit confirmation; the idempotency key stops double-submits. */
export async function adjustWorkspaceCredits(admin: AdminContext, workspaceId: string, raw: unknown, idempotencyKey: string) {
  const v = adjustmentInput.parse(raw);
  const [ws] = await db().select({ id: schema.workspaces.id }).from(schema.workspaces).where(eq(schema.workspaces.id, z.uuid().parse(workspaceId)));
  if (!ws) throw new AdminError("Workspace not found.");
  const res = await adjustCredits(ws.id, admin.userId, v.amount, v.reason, idempotencyKey);
  if (!res.duplicate) await audit(admin, "admin.credits_adjusted", ws.id, "credit_ledger", res.entry.id, { amount: v.amount });
  return res;
}

export async function listSupport(status?: "open" | "in_progress" | "resolved") {
  const t = schema.supportRequests;
  const q = db()
    .select({
      id: t.id, subject: t.subject, category: t.category, message: t.message, status: t.status, adminNote: t.adminNote,
      createdAt: t.createdAt, workspaceId: t.workspaceId, userEmail: schema.user.email,
    })
    .from(t)
    .innerJoin(schema.user, eq(schema.user.id, t.userId));
  return (status ? q.where(eq(t.status, status)) : q).orderBy(desc(t.createdAt)).limit(100);
}

export const supportUpdateInput = z.object({
  status: z.enum(["open", "in_progress", "resolved"]),
  adminNote: z.string().trim().max(2000).optional().transform((v) => v || undefined),
});

export async function updateSupportRequest(admin: AdminContext, id: string, raw: unknown) {
  const v = supportUpdateInput.parse(raw);
  const [row] = await db()
    .update(schema.supportRequests)
    .set({ status: v.status, adminNote: v.adminNote ?? null, updatedAt: new Date() })
    .where(eq(schema.supportRequests.id, z.uuid().parse(id)))
    .returning();
  if (!row) throw new AdminError("Support request not found.");
  await audit(admin, "admin.support_updated", row.workspaceId, "support_request", row.id, { status: v.status });
  return row;
}
