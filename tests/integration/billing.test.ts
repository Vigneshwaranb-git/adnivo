import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq, inArray } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { deleteObject } from "@/lib/storage/local";
import { provisionUser } from "@/modules/workspaces/service";
import { ForbiddenError, type ActorContext } from "@/modules/workspaces/permissions";
import * as projects from "@/modules/projects/service";
import * as briefs from "@/modules/briefs/service";
import * as gen from "@/modules/generation/service";
import * as credits from "@/modules/billing/credits";
import { getBillingState, requestCancellation } from "@/modules/billing/subscriptions";
import { sandboxProvider, signSandboxBody } from "@/modules/billing/payment/sandbox";
import { InvalidSignatureError } from "@/modules/billing/payment/types";
import { handleWebhook } from "@/modules/billing/webhook";
import { getPlanByKey } from "@/modules/billing/subscriptions";
import type { VideoProvider } from "@/modules/providers/types";

const stamp = Date.now();
const ids = [`bl-a-${stamp}`, `bl-b-${stamp}`, `bl-c-${stamp}`, `bl-d-${stamp}`];
let A: ActorContext; // credit/job tests
let B: ActorContext; // second workspace for isolation
let C: ActorContext; // project-limit tests
let D: ActorContext; // webhook/subscription tests
const stored: string[] = [];

const videoInput = {
  productName: "Chai Co", description: "Tea", audience: "Everyone", objective: "sales", keyMessage: "Fresh",
  tone: "premium", cta: "Buy", language: "English", platform: "instagram", aspectRatio: "9:16", durationSeconds: 30,
};
const mp4 = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypisom"), Buffer.alloc(64)]);

// Test-only paid providers (production only has the free manual handoff).
const base: VideoProvider = {
  key: "manual_handoff",
  getCapabilities: async () => ({ canGenerate: false, canEdit: false, canExport: false, requiresUserHandoff: true, supportedAspectRatios: [] }),
  submit: async () => ({ status: "needs_user_action" }),
  creditCost: () => 5,
};
const paidFailing: VideoProvider = { ...base, submit: async () => { throw new Error("provider down"); } };

async function makeWs(id: string): Promise<ActorContext> {
  await db().insert(schema.user).values({ id, name: id, email: `${id}@example.test` });
  return { userId: id, workspaceId: await provisionUser({ userId: id, displayName: id }), role: "owner" };
}

async function approved(actor: ActorContext) {
  const project = await projects.createProject(actor, { name: "P", type: "video" });
  await briefs.saveBrief(actor, project.id, "video", videoInput, { fillStarter: true });
  const [latest] = await briefs.listVideoBriefs(actor, project.id);
  return { project, brief: await briefs.approveBrief(actor, latest.id) };
}

function event(type: string, data: Record<string, unknown>, id = `evt_${crypto.randomUUID()}`) {
  const body = JSON.stringify({ id, type, data });
  return { body, sig: signSandboxBody(body), id };
}

async function checkoutFor(actor: ActorContext, planKey: string) {
  const plan = (await getPlanByKey(planKey))!;
  const [s] = await db().insert(schema.checkoutSessions).values({ workspaceId: actor.workspaceId, planId: plan.id, provider: "sandbox", createdBy: actor.userId }).returning();
  return s;
}

beforeAll(async () => {
  [A, B, C, D] = [await makeWs(ids[0]), await makeWs(ids[1]), await makeWs(ids[2]), await makeWs(ids[3])];
});

afterAll(async () => {
  for (const k of stored) await deleteObject(k);
  await db().delete(schema.workspaces).where(inArray(schema.workspaces.ownerUserId, ids));
  await db().delete(schema.user).where(inArray(schema.user.id, ids));
});

describe("workspace bootstrap", () => {
  it("gives every new workspace a Free subscription and one-time trial credits", async () => {
    const s = await getBillingState(A.workspaceId);
    expect(s.plan.key).toBe("free");
    expect(await credits.getBalance(A.workspaceId)).toBe(20);
    expect(await credits.ledgerSum(A.workspaceId)).toBe(20);
  });
});

describe("credit ledger", () => {
  it("is idempotent per key and keeps cache equal to the ledger sum", async () => {
    const a = await credits.grantCredits(B.workspaceId, 10, "k-dup", "test grant");
    const b = await credits.grantCredits(B.workspaceId, 10, "k-dup", "test grant");
    expect(a.duplicate).toBe(false);
    expect(b.duplicate).toBe(true);
    expect(await credits.getBalance(B.workspaceId)).toBe(30);
    expect(await credits.ledgerSum(B.workspaceId)).toBe(30);
  });

  it("never lets parallel reservations overspend", async () => {
    const before = await credits.getBalance(A.workspaceId); // 20
    const results = await Promise.allSettled(
      Array.from({ length: 8 }, (_, i) => credits.reserveCredits(A.workspaceId, 3, { type: "race", id: `r${i}` })),
    );
    const ok = results.filter((r) => r.status === "fulfilled").length;
    const rejected = results.filter((r) => r.status === "rejected" && r.reason instanceof credits.InsufficientCreditsError).length;
    expect(ok).toBe(Math.floor(before / 3));
    expect(ok + rejected).toBe(8);
    const bal = await credits.getBalance(A.workspaceId);
    expect(bal).toBe(before - ok * 3);
    expect(bal).toBeGreaterThanOrEqual(0);
    expect(await credits.ledgerSum(A.workspaceId)).toBe(bal);
    // give them back so later tests start from a known balance
    for (let i = 0; i < 8; i++) {
      if (await credits.hasOpenReservation(A.workspaceId, { type: "race", id: `r${i}` })) await credits.releaseCredits(A.workspaceId, { type: "race", id: `r${i}` });
    }
    expect(await credits.getBalance(A.workspaceId)).toBe(before);
  });

  it("reserve -> consume is final; release and refund follow the rules", async () => {
    const ref = { type: "t", id: "life-1" };
    await credits.reserveCredits(B.workspaceId, 4, ref);
    expect(await credits.getBalance(B.workspaceId)).toBe(26);
    await credits.consumeCredits(B.workspaceId, ref);
    expect(await credits.getBalance(B.workspaceId)).toBe(26);
    await expect(credits.releaseCredits(B.workspaceId, ref)).rejects.toThrow(/already consumed/i);
    await credits.refundCredits(B.workspaceId, ref);
    expect(await credits.getBalance(B.workspaceId)).toBe(30);
    expect((await credits.refundCredits(B.workspaceId, ref)).duplicate).toBe(true); // no double refund
    expect(await credits.getBalance(B.workspaceId)).toBe(30);

    const ref2 = { type: "t", id: "life-2" };
    await credits.reserveCredits(B.workspaceId, 5, ref2);
    await credits.releaseCredits(B.workspaceId, ref2);
    await expect(credits.consumeCredits(B.workspaceId, ref2)).rejects.toThrow(/released/i);
    expect(await credits.getBalance(B.workspaceId)).toBe(30);
    expect(await credits.ledgerSum(B.workspaceId)).toBe(30);
  });

  it("rejects bad amounts and unreserved operations", async () => {
    await expect(credits.reserveCredits(B.workspaceId, 0, { type: "t", id: "z" })).rejects.toThrow();
    await expect(credits.reserveCredits(B.workspaceId, 1.5, { type: "t", id: "z" })).rejects.toThrow();
    await expect(credits.consumeCredits(B.workspaceId, { type: "t", id: "never" })).rejects.toThrow(/no reservation/i);
    await expect(credits.reserveCredits(B.workspaceId, 9999, { type: "t", id: "big" })).rejects.toBeInstanceOf(credits.InsufficientCreditsError);
  });

  it("admin adjustments need a reason, are audited and cannot go negative", async () => {
    await expect(credits.adjustCredits(B.workspaceId, B.userId, 5, " ", "adj-0")).rejects.toThrow(/reason/i);
    await credits.adjustCredits(B.workspaceId, B.userId, 7, "goodwill", "adj-1");
    expect(await credits.getBalance(B.workspaceId)).toBe(37);
    await expect(credits.adjustCredits(B.workspaceId, B.userId, -1000, "oops", "adj-2")).rejects.toBeInstanceOf(credits.InsufficientCreditsError);
    const audits = await db().select().from(schema.auditLogs).where(eq(schema.auditLogs.workspaceId, B.workspaceId));
    expect(audits.some((a) => a.action === "credits.adjusted")).toBe(true);
  });

  it("keeps workspaces separate", async () => {
    const ledgerA = await credits.listLedger(A.workspaceId, 200);
    expect(ledgerA.every((l) => l.workspaceId === A.workspaceId)).toBe(true);
  });
});

describe("job credit lifecycle (test-only paid provider)", () => {
  beforeAll(async () => {
    // Roomier project limit WITHOUT granting credits, so balances stay predictable.
    const studio = (await getPlanByKey("studio"))!;
    await db().update(schema.subscriptions).set({ planId: studio.id }).where(eq(schema.subscriptions.workspaceId, A.workspaceId));
    await db().update(schema.subscriptions).set({ planId: studio.id }).where(eq(schema.subscriptions.workspaceId, B.workspaceId));
  });

  it("reserves on submit, consumes on successful import", async () => {
    const before = await credits.getBalance(A.workspaceId);
    const { brief } = await approved(A);
    const job = await gen.submitJob(A, brief.id, `bl-key-${stamp}-1`, base);
    expect(job.status).toBe("needs_user_action");
    expect(await credits.getBalance(A.workspaceId)).toBe(before - 5);
    const out = await gen.importOutput(A, job.id, { name: "a.mp4", data: mp4 });
    stored.push(out.storageKey);
    expect(await credits.getBalance(A.workspaceId)).toBe(before - 5); // consumed, not returned
    expect(await credits.hasOpenReservation(A.workspaceId, { type: "generation_job", id: job.id })).toBe(false);
  });

  it("releases on cancel", async () => {
    const before = await credits.getBalance(A.workspaceId);
    const { brief } = await approved(A);
    const job = await gen.submitJob(A, brief.id, `bl-key-${stamp}-2`, base);
    expect(await credits.getBalance(A.workspaceId)).toBe(before - 5);
    await gen.cancelJob(A, job.id);
    expect(await credits.getBalance(A.workspaceId)).toBe(before);
  });

  it("releases when the provider fails", async () => {
    const before = await credits.getBalance(A.workspaceId);
    const { brief } = await approved(A);
    const job = await gen.submitJob(A, brief.id, `bl-key-${stamp}-3`, paidFailing);
    expect(job.status).toBe("failed");
    expect(await credits.getBalance(A.workspaceId)).toBe(before);
    expect(await credits.ledgerSum(A.workspaceId)).toBe(before);
  });

  it("fails the job safely, without charging, when credits are insufficient", async () => {
    const { brief } = await approved(B);
    const expensive: VideoProvider = { ...base, creditCost: () => 100000 };
    const before = await credits.getBalance(B.workspaceId);
    const job = await gen.submitJob(B, brief.id, `bl-key-${stamp}-4`, expensive);
    expect(job.status).toBe("failed");
    expect(job.errorCode).toBe("insufficient_credits");
    expect(await credits.getBalance(B.workspaceId)).toBe(before);
  });

  it("charges nothing for the real manual-handoff provider", async () => {
    const before = await credits.getBalance(A.workspaceId);
    const { brief } = await approved(A);
    const job = await gen.submitJob(A, brief.id, `bl-key-${stamp}-5`);
    expect(job.status).toBe("needs_user_action");
    expect(await credits.getBalance(A.workspaceId)).toBe(before);
  });
});

describe("entitlements", () => {
  it("enforces the Free plan project limit and ignores archived projects", async () => {
    const made = [];
    for (let i = 0; i < 3; i++) made.push(await projects.createProject(C, { name: `P${i}`, type: "static" }));
    await expect(projects.createProject(C, { name: "P4", type: "static" })).rejects.toThrow(/allows 3 active projects/i);
    await projects.setArchived(C, made[0].id, true);
    await expect(projects.createProject(C, { name: "P4", type: "static" })).resolves.toBeTruthy();
  });
});

describe("billing webhooks (sandbox provider)", () => {
  it("rejects missing, wrong and tampered signatures", async () => {
    const s = await checkoutFor(D, "creator");
    const { body } = event("checkout.completed", { sessionId: s.id, paymentId: "p1" });
    await expect(handleWebhook(sandboxProvider, body, null)).rejects.toBeInstanceOf(InvalidSignatureError);
    await expect(handleWebhook(sandboxProvider, body, "deadbeef")).rejects.toBeInstanceOf(InvalidSignatureError);
    await expect(handleWebhook(sandboxProvider, body, "zz-not-hex")).rejects.toBeInstanceOf(InvalidSignatureError);
    const good = signSandboxBody(body);
    await expect(handleWebhook(sandboxProvider, body.replace("p1", "p2"), good)).rejects.toBeInstanceOf(InvalidSignatureError);
    expect((await getBillingState(D.workspaceId)).plan.key).toBe("free");
  });

  it("activates the plan once, grants credits once, and ignores duplicate events", async () => {
    const s = await checkoutFor(D, "creator");
    const before = await credits.getBalance(D.workspaceId);
    const ev = event("checkout.completed", { sessionId: s.id, paymentId: `pay-${stamp}-1` });
    expect((await handleWebhook(sandboxProvider, ev.body, ev.sig)).status).toBe("processed");
    expect((await handleWebhook(sandboxProvider, ev.body, ev.sig)).status).toBe("duplicate");

    const st = await getBillingState(D.workspaceId);
    expect(st.plan.key).toBe("creator");
    expect(st.subscription.status).toBe("active");
    expect(await credits.getBalance(D.workspaceId)).toBe(before + 200);

    const pays = await db().select().from(schema.payments).where(eq(schema.payments.workspaceId, D.workspaceId));
    expect(pays).toHaveLength(1);
    expect(pays[0].amountMinorUnits).toBe(st.plan.priceMinorUnits); // from our catalogue, not the event
    expect(pays[0].status).toBe("succeeded");

    // the same checkout session cannot be replayed under a NEW event id to double-grant
    const replay = event("checkout.completed", { sessionId: s.id, paymentId: `pay-${stamp}-1` });
    await handleWebhook(sandboxProvider, replay.body, replay.sig);
    expect(await credits.getBalance(D.workspaceId)).toBe(before + 200);
    expect((await db().select().from(schema.payments).where(eq(schema.payments.workspaceId, D.workspaceId)))).toHaveLength(1);
  });

  it("renewal extends the period and grants credits for the new period only", async () => {
    const before = await credits.getBalance(D.workspaceId);
    const { subscription } = await getBillingState(D.workspaceId);
    const ev = event("invoice.paid", { workspaceId: D.workspaceId, paymentId: `pay-${stamp}-2` });
    await handleWebhook(sandboxProvider, ev.body, ev.sig);
    const after = await getBillingState(D.workspaceId);
    expect(after.subscription.currentPeriodEnd!.getTime()).toBeGreaterThan(subscription.currentPeriodEnd!.getTime());
    expect(await credits.getBalance(D.workspaceId)).toBe(before + 200);
    await handleWebhook(sandboxProvider, ev.body, ev.sig); // duplicate
    expect(await credits.getBalance(D.workspaceId)).toBe(before + 200);
  });

  it("a failed checkout leaves the plan unchanged and records a failed payment", async () => {
    const planBefore = (await getBillingState(B.workspaceId)).plan.key;
    const s = await checkoutFor(B, "pro");
    const ev = event("payment.failed", { workspaceId: B.workspaceId, paymentId: `pay-${stamp}-f`, sessionId: s.id });
    await handleWebhook(sandboxProvider, ev.body, ev.sig);
    expect((await getBillingState(B.workspaceId)).plan.key).toBe(planBefore);
    expect((await getBillingState(B.workspaceId)).plan.key).not.toBe("pro");
    const pays = await db().select().from(schema.payments).where(eq(schema.payments.workspaceId, B.workspaceId));
    expect(pays.map((p) => p.status)).toEqual(["failed"]);
  });

  it("ignores checkout events for another workspace's unknown session", async () => {
    const ev = event("checkout.completed", { sessionId: crypto.randomUUID(), paymentId: "ghost" });
    expect((await handleWebhook(sandboxProvider, ev.body, ev.sig)).status).toBe("ignored");
  });

  it("failed renewal -> past_due with grace, then reverts to Free after grace", async () => {
    const ev = event("payment.failed", { workspaceId: D.workspaceId, paymentId: `pay-${stamp}-3` });
    await handleWebhook(sandboxProvider, ev.body, ev.sig);
    const st = await getBillingState(D.workspaceId);
    expect(st.subscription.status).toBe("past_due");
    expect(st.plan.key).toBe("creator"); // still entitled during grace
    await db().update(schema.subscriptions).set({ graceUntil: new Date(Date.now() - 1000) }).where(eq(schema.subscriptions.workspaceId, D.workspaceId));
    expect((await getBillingState(D.workspaceId)).plan.key).toBe("free");
  });

  it("cancel at period end keeps the plan until then, and is owner/admin only", async () => {
    const s = await checkoutFor(D, "pro");
    const ev = event("checkout.completed", { sessionId: s.id, paymentId: `pay-${stamp}-4` });
    await handleWebhook(sandboxProvider, ev.body, ev.sig);
    await expect(requestCancellation({ ...D, role: "editor" }, true)).rejects.toBeInstanceOf(ForbiddenError);
    await requestCancellation(D, true);
    expect((await getBillingState(D.workspaceId)).plan.key).toBe("pro");
    await db().update(schema.subscriptions).set({ currentPeriodEnd: new Date(Date.now() - 1000) }).where(eq(schema.subscriptions.workspaceId, D.workspaceId));
    expect((await getBillingState(D.workspaceId)).plan.key).toBe("free");
    await expect(requestCancellation(D, true)).rejects.toThrow(/nothing to cancel/i);
  });
});
