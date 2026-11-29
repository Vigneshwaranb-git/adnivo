import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq, inArray } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { provisionUser } from "@/modules/workspaces/service";
import type { ActorContext } from "@/modules/workspaces/permissions";
import * as support from "@/modules/support/service";
import * as admin from "@/modules/admin/service";
import { getBalance, ledgerSum } from "@/modules/billing/credits";

const stamp = Date.now();
const ids = [`ad-a-${stamp}`, `ad-b-${stamp}`];
let A: ActorContext;
let B: ActorContext;
const ADMIN = { userId: `admin-${stamp}`, email: "admin@example.test" };

async function makeWs(id: string): Promise<ActorContext> {
  await db().insert(schema.user).values({ id, name: id, email: `${id}@example.test` });
  return { userId: id, workspaceId: await provisionUser({ userId: id, displayName: id }), role: "owner" };
}

beforeAll(async () => {
  [A, B] = [await makeWs(ids[0]), await makeWs(ids[1])];
});

afterAll(async () => {
  await db().delete(schema.auditLogs).where(eq(schema.auditLogs.actorUserId, ADMIN.userId));
  await db().delete(schema.workspaces).where(inArray(schema.workspaces.ownerUserId, ids));
  await db().delete(schema.user).where(inArray(schema.user.id, ids));
});

describe("support requests (requires local Postgres)", () => {
  it("saves a request for the caller's workspace and shows it only to them", async () => {
    const r = await support.createSupportRequest(A, { subject: "Need help", category: "billing", message: "My invoice looks wrong" });
    expect(r.status).toBe("open");
    expect((await support.listMySupportRequests(A)).map((x) => x.id)).toContain(r.id);
    expect((await support.listMySupportRequests(B)).map((x) => x.id)).not.toContain(r.id);
  });

  it("lets viewers ask for help, but never exposes the internal admin note", async () => {
    const viewer: ActorContext = { ...A, role: "viewer" };
    const r = await support.createSupportRequest(viewer, { subject: "Viewer question", category: "general", message: "How do I export?" });
    await admin.updateSupportRequest(ADMIN, r.id, { status: "in_progress", adminNote: "internal: check logs" });
    const mine = await support.listMySupportRequests(viewer);
    const found = mine.find((x) => x.id === r.id)!;
    expect(found.status).toBe("in_progress");
    expect(JSON.stringify(found)).not.toContain("internal");
  });

  it("validates input and rate-limits to 10 per day", async () => {
    await expect(support.createSupportRequest(B, { subject: "x", category: "general", message: "short" })).rejects.toThrow();
    for (let i = 0; i < 10; i++) await support.createSupportRequest(B, { subject: `Req ${i}`, category: "general", message: "a long enough message" });
    await expect(support.createSupportRequest(B, { subject: "One more", category: "general", message: "a long enough message" })).rejects.toBeInstanceOf(support.SupportError);
  });
});

describe("admin operations (requires local Postgres)", () => {
  it("finds workspaces by name or owner email, treating wildcards literally", async () => {
    expect((await admin.searchWorkspaces(ids[0])).map((w) => w.id)).toContain(A.workspaceId);
    expect((await admin.searchWorkspaces("%")).length).toBe(0);
    expect((await admin.searchWorkspaces()).length).toBeGreaterThan(0);
  });

  it("workspace detail returns safe diagnostics and records an audit entry for the admin", async () => {
    const d = await admin.getWorkspaceDetail(ADMIN, A.workspaceId);
    expect(d?.workspace.ownerEmail).toBe(`${ids[0]}@example.test`);
    expect(d?.billing.plan.key).toBe("free");
    expect(Object.keys(d!.jobs[0] ?? { id: 1 })).not.toContain("inputMetadata");
    const audits = await db().select().from(schema.auditLogs).where(eq(schema.auditLogs.actorUserId, ADMIN.userId));
    expect(audits.some((a) => a.action === "admin.workspace_viewed" && a.workspaceId === A.workspaceId)).toBe(true);
    expect(await admin.getWorkspaceDetail(ADMIN, "not-a-uuid")).toBeNull();
    expect(await admin.getWorkspaceDetail(ADMIN, crypto.randomUUID())).toBeNull();
  });

  it("adjusts credits only with confirmation and a reason, is idempotent, and is audited", async () => {
    const before = await getBalance(A.workspaceId);
    const good = { amount: "15", reason: "goodwill credit", confirm: true };
    await expect(admin.adjustWorkspaceCredits(ADMIN, A.workspaceId, { ...good, confirm: false }, "k-1-aaaa")).rejects.toThrow();
    await expect(admin.adjustWorkspaceCredits(ADMIN, A.workspaceId, { ...good, reason: "" }, "k-1-aaaa")).rejects.toThrow();
    expect(await getBalance(A.workspaceId)).toBe(before);

    await admin.adjustWorkspaceCredits(ADMIN, A.workspaceId, good, `admin:k-2-${stamp}`);
    await admin.adjustWorkspaceCredits(ADMIN, A.workspaceId, good, `admin:k-2-${stamp}`); // replay
    expect(await getBalance(A.workspaceId)).toBe(before + 15);
    expect(await ledgerSum(A.workspaceId)).toBe(before + 15);

    const audits = await db().select().from(schema.auditLogs).where(eq(schema.auditLogs.workspaceId, A.workspaceId));
    expect(audits.filter((a) => a.action === "admin.credits_adjusted")).toHaveLength(1);
    expect(audits.some((a) => a.action === "credits.adjusted" && a.actorUserId === ADMIN.userId)).toBe(true);
  });

  it("cannot push a balance below zero or adjust a missing workspace", async () => {
    const before = await getBalance(A.workspaceId);
    await expect(admin.adjustWorkspaceCredits(ADMIN, A.workspaceId, { amount: "-99999", reason: "too much", confirm: true }, `admin:k-3-${stamp}`)).rejects.toThrow();
    expect(await getBalance(A.workspaceId)).toBe(before);
    await expect(admin.adjustWorkspaceCredits(ADMIN, crypto.randomUUID(), { amount: "5", reason: "ghost wsp", confirm: true }, `admin:k-4-${stamp}`)).rejects.toThrow(/not found/i);
  });

  it("manages support requests with an audit trail", async () => {
    const r = await support.createSupportRequest(A, { subject: "Delete my data", category: "data_deletion", message: "Please delete my account" });
    const open = await admin.listSupport("open");
    expect(open.map((x) => x.id)).toContain(r.id);
    const updated = await admin.updateSupportRequest(ADMIN, r.id, { status: "resolved", adminNote: "verified identity, handled" });
    expect(updated.status).toBe("resolved");
    expect((await admin.listSupport("open")).map((x) => x.id)).not.toContain(r.id);
    await expect(admin.updateSupportRequest(ADMIN, crypto.randomUUID(), { status: "resolved" })).rejects.toThrow(/not found/i);
    await expect(admin.updateSupportRequest(ADMIN, r.id, { status: "bogus" })).rejects.toThrow();
    const audits = await db().select().from(schema.auditLogs).where(eq(schema.auditLogs.actorUserId, ADMIN.userId));
    expect(audits.some((a) => a.action === "admin.support_updated" && a.resourceId === r.id)).toBe(true);
  });
});
