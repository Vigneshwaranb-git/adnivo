import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { inArray } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { deleteObject } from "@/lib/storage/local";
import { provisionUser } from "@/modules/workspaces/service";
import { useStudioPlan } from "../helpers";
import { ForbiddenError, type ActorContext } from "@/modules/workspaces/permissions";
import * as projects from "@/modules/projects/service";
import * as briefs from "@/modules/briefs/service";
import * as gen from "@/modules/generation/service";
import type { VideoProvider } from "@/modules/providers/types";

const stamp = Date.now();
const ids = [`mo-a-${stamp}`, `mo-b-${stamp}`];
let A: ActorContext;
let B: ActorContext;
const stored: string[] = [];

const input = {
  productName: "Chai Co",
  description: "Tea",
  audience: "Everyone",
  objective: "sales" as const,
  keyMessage: "Fresh",
  tone: "premium" as const,
  cta: "Buy",
  language: "English" as const,
  platform: "instagram" as const,
  aspectRatio: "9:16" as const,
  durationSeconds: 30,
};
const mp4 = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypisom"), Buffer.alloc(64)]);

// Test-only mock provider: always fails, to exercise failure handling and retry.
const failingProvider: VideoProvider = {
  key: "manual_handoff",
  getCapabilities: async () => ({
    canGenerate: false,
    canEdit: false,
    canExport: false,
    requiresUserHandoff: true,
    supportedAspectRatios: [],
  }),
  submit: async () => {
    throw new Error("boom: secret-provider-detail");
  },
};

async function approvedBrief(actor: ActorContext) {
  const project = await projects.createProject(actor, { name: "P", type: "video" });
  await briefs.saveVideoBrief(actor, project.id, input, { fillOutline: true });
  const [latest] = await briefs.listVideoBriefs(actor, project.id);
  const approved = await briefs.approveBrief(actor, latest.id);
  return { project, brief: approved };
}

beforeAll(async () => {
  for (const id of ids) await db().insert(schema.user).values({ id, name: id, email: `${id}@example.test` });
  A = { userId: ids[0], workspaceId: await provisionUser({ userId: ids[0], displayName: "A" }), role: "owner" };
  B = { userId: ids[1], workspaceId: await provisionUser({ userId: ids[1], displayName: "B" }), role: "owner" };
  await useStudioPlan(A.workspaceId);
  await useStudioPlan(B.workspaceId);
});

afterAll(async () => {
  for (const k of stored) await deleteObject(k);
  await db().delete(schema.workspaces).where(inArray(schema.workspaces.ownerUserId, ids));
  await db().delete(schema.user).where(inArray(schema.user.id, ids));
});

describe("motion workflow (requires local Postgres)", () => {
  it("versions briefs: draft edits in place, approved is immutable and spawns a new draft", async () => {
    const { project, brief } = await approvedBrief(A);
    expect(brief.status).toBe("approved");
    expect(brief.version).toBe(1);

    const v2 = await briefs.saveVideoBrief(A, project.id, { ...input, keyMessage: "Fresher" });
    expect(v2.version).toBe(2);
    expect(v2.status).toBe("draft");
    const v2again = await briefs.saveVideoBrief(A, project.id, { ...input, keyMessage: "Freshest" });
    expect(v2again.id).toBe(v2.id);

    const all = await briefs.listVideoBriefs(A, project.id);
    expect(all.find((b) => b.version === 1)?.briefJson.keyMessage).toBe("Fresh");
  });

  it("requires script and storyboard to approve", async () => {
    const project = await projects.createProject(A, { name: "NoScript", type: "video" });
    const draft = await briefs.saveVideoBrief(A, project.id, input);
    await expect(briefs.approveBrief(A, draft.id)).rejects.toThrow(/script/i);
  });

  it("refuses video briefs on static projects", async () => {
    const project = await projects.createProject(A, { name: "Static", type: "static" });
    await expect(briefs.saveVideoBrief(A, project.id, input)).rejects.toThrow();
  });

  it("submits idempotently, hands off, and imports a video", async () => {
    const { project, brief } = await approvedBrief(A);
    const key = `key-${stamp}-1`;
    const job = await gen.submitVideoJob(A, brief.id, key);
    expect(job.status).toBe("needs_user_action");
    expect(job.providerKey).toBe("manual_handoff");
    expect((await gen.submitVideoJob(A, brief.id, key)).id).toBe(job.id);
    await expect(gen.submitVideoJob(A, brief.id, `key-${stamp}-2`)).rejects.toThrow(/in progress/i);
    expect((await projects.getProject(A, project.id))?.status).toBe("processing");

    await expect(
      gen.importVideo(A, job.id, { name: "x.mp4", data: Buffer.from("<html>nope</html>") }),
    ).rejects.toThrow(/unsupported/i);
    const out = await gen.importVideo(A, job.id, { name: "../My Ad!.mp4", data: mp4 });
    stored.push(out.storageKey);
    expect(out.sourceType).toBe("user_uploaded");
    expect(out.originalFilename).toBe("My Ad.mp4");
    expect(out.storageKey).not.toContain("My Ad");
    expect((await gen.getJob(A, job.id))?.status).toBe("completed");
    expect((await projects.getProject(A, project.id))?.status).toBe("completed");
    await expect(gen.importVideo(A, job.id, { name: "again.mp4", data: mp4 })).rejects.toThrow(/not waiting/i);
  });

  it("records a safe failure and retries as a new attempt", async () => {
    const { project, brief } = await approvedBrief(A);
    const failed = await gen.submitVideoJob(A, brief.id, `key-${stamp}-f`, failingProvider);
    expect(failed.status).toBe("failed");
    expect(failed.safeErrorMessage).not.toContain("secret-provider-detail");
    expect((await projects.getProject(A, project.id))?.status).toBe("failed");

    const retried = await gen.retryJob(A, failed.id, `key-${stamp}-r`);
    expect(retried.id).not.toBe(failed.id);
    expect(retried.status).toBe("needs_user_action");
    await expect(gen.retryJob(A, retried.id, `key-${stamp}-r2`)).rejects.toThrow(/only failed/i);
  });

  it("cancels an active job and returns the project to draft", async () => {
    const { project, brief } = await approvedBrief(A);
    const job = await gen.submitVideoJob(A, brief.id, `key-${stamp}-c`);
    expect((await gen.cancelJob(A, job.id)).status).toBe("cancelled");
    expect((await projects.getProject(A, project.id))?.status).toBe("draft");
    await expect(gen.cancelJob(A, job.id)).rejects.toThrow();
  });

  it("isolates briefs, jobs and outputs between workspaces", async () => {
    const { project, brief } = await approvedBrief(A);
    const job = await gen.submitVideoJob(A, brief.id, `key-${stamp}-i`);
    const out = await gen.importVideo(A, job.id, { name: "a.mp4", data: mp4 });
    stored.push(out.storageKey);

    expect(await briefs.getBrief(B, brief.id)).toBeNull();
    expect(await gen.getJob(B, job.id)).toBeNull();
    expect(await gen.getOutput(B, out.id)).toBeNull();
    expect(await briefs.listVideoBriefs(B, project.id)).toHaveLength(0);
    await expect(briefs.approveBrief(B, brief.id)).rejects.toThrow();
    await expect(gen.submitVideoJob(B, brief.id, `key-${stamp}-x`)).rejects.toThrow(/not found/i);
    await expect(gen.importVideo(B, job.id, { name: "x.mp4", data: mp4 })).rejects.toThrow(/not found/i);
    await expect(gen.cancelJob(B, job.id)).rejects.toThrow();
  });

  it("enforces viewer read-only", async () => {
    const { brief } = await approvedBrief(A);
    const viewer: ActorContext = { ...A, role: "viewer" };
    await expect(gen.submitVideoJob(viewer, brief.id, `key-${stamp}-v`)).rejects.toBeInstanceOf(ForbiddenError);
    await expect(briefs.approveBrief(viewer, brief.id)).rejects.toBeInstanceOf(ForbiddenError);
  });
});
