import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { inArray } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { deleteObject } from "@/lib/storage/local";
import { provisionUser } from "@/modules/workspaces/service";
import { useStudioPlan } from "../helpers";
import type { ActorContext } from "@/modules/workspaces/permissions";
import * as projects from "@/modules/projects/service";
import * as briefs from "@/modules/briefs/service";
import * as gen from "@/modules/generation/service";

const stamp = Date.now();
const ids = [`ds-a-${stamp}`, `ds-b-${stamp}`];
let A: ActorContext;
let B: ActorContext;
const stored: string[] = [];

const staticInput = {
  productName: "Chai Co",
  description: "Single-estate tea. Picked by hand.",
  audience: "Everyone",
  objective: "sales",
  keyMessage: "Fresh",
  headline: "Fresh from Assam",
  cta: "Shop now",
  tone: "premium",
  layout: "image_led",
  copyStyle: "benefit_led",
  platform: "instagram",
  format: "instagram_square",
  language: "English",
};
const videoInput = {
  productName: "Chai Co",
  description: "Tea",
  audience: "Everyone",
  objective: "sales",
  keyMessage: "Fresh",
  tone: "premium",
  cta: "Buy",
  language: "English",
  platform: "instagram",
  aspectRatio: "9:16",
  durationSeconds: 30,
};
const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64)]);
const mp4 = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypisom"), Buffer.alloc(64)]);

async function approvedStatic(actor: ActorContext, type: "static" | "campaign" = "static") {
  const project = await projects.createProject(actor, { name: "S", type });
  await briefs.saveBrief(actor, project.id, "static", staticInput, { fillStarter: true });
  const [latest] = await briefs.listStaticBriefs(actor, project.id);
  return { project, brief: await briefs.approveBrief(actor, latest.id) };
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

describe("design workflow (requires local Postgres)", () => {
  it("runs brief -> approve -> handoff -> image import for a static project", async () => {
    const { project, brief } = await approvedStatic(A);
    expect(brief.creativeType).toBe("static");
    expect((brief.briefJson as { supportingCopy?: string }).supportingCopy).toBeTruthy();

    const job = await gen.submitJob(A, brief.id, `ds-key-${stamp}-1`);
    expect(job.jobType).toBe("static_ad");
    expect(job.status).toBe("needs_user_action");

    await expect(gen.importOutput(A, job.id, { name: "x.png", data: mp4 })).rejects.toThrow(/unsupported/i);
    await expect(gen.importOutput(A, job.id, { name: "x.png", data: Buffer.from("<svg onload=alert(1)>") })).rejects.toThrow(/unsupported/i);
    const out = await gen.importOutput(A, job.id, { name: "My Ad.png", data: png });
    stored.push(out.storageKey);
    expect(out.outputType).toBe("static");
    expect(out.mimeType).toBe("image/png");
    expect(out.sourceType).toBe("user_uploaded");
    expect((await projects.getProject(A, project.id))?.status).toBe("completed");
  });

  it("does not let a video brief be saved on a static project, or a static brief on a video project", async () => {
    const s = await projects.createProject(A, { name: "S2", type: "static" });
    await expect(briefs.saveBrief(A, s.id, "video", videoInput)).rejects.toThrow();
    const v = await projects.createProject(A, { name: "V2", type: "video" });
    await expect(briefs.saveBrief(A, v.id, "static", staticInput)).rejects.toThrow();
  });

  it("campaign: video and static jobs run side by side; project completes only with both outputs", async () => {
    const { project, brief: sBrief } = await approvedStatic(A, "campaign");
    await briefs.saveBrief(A, project.id, "video", videoInput, { fillStarter: true });
    const [vLatest] = await briefs.listVideoBriefs(A, project.id);
    const vBrief = await briefs.approveBrief(A, vLatest.id);

    const sJob = await gen.submitJob(A, sBrief.id, `ds-key-${stamp}-s`);
    const vJob = await gen.submitJob(A, vBrief.id, `ds-key-${stamp}-v`); // not blocked by the static job
    expect(sJob.jobType).toBe("static_ad");
    expect(vJob.jobType).toBe("video_ad");

    const sOut = await gen.importOutput(A, sJob.id, { name: "a.png", data: png });
    stored.push(sOut.storageKey);
    expect((await projects.getProject(A, project.id))?.status).toBe("review");

    const vOut = await gen.importOutput(A, vJob.id, { name: "a.mp4", data: mp4 });
    stored.push(vOut.storageKey);
    expect((await projects.getProject(A, project.id))?.status).toBe("completed");

    expect((await gen.listOutputs(A, project.id, "static")).map((o) => o.id)).toEqual([sOut.id]);
    expect((await gen.listJobs(A, project.id, "video")).map((j) => j.id)).toEqual([vJob.id]);
  });

  it("blocks a second active job of the same type", async () => {
    const { brief } = await approvedStatic(A);
    await gen.submitJob(A, brief.id, `ds-key-${stamp}-d1`);
    await expect(gen.submitJob(A, brief.id, `ds-key-${stamp}-d2`)).rejects.toThrow(/in progress/i);
  });

  it("isolates static briefs, jobs and outputs between workspaces", async () => {
    const { project, brief } = await approvedStatic(A);
    const job = await gen.submitJob(A, brief.id, `ds-key-${stamp}-iso`);
    const out = await gen.importOutput(A, job.id, { name: "a.png", data: png });
    stored.push(out.storageKey);

    expect(await briefs.getBrief(B, brief.id)).toBeNull();
    expect(await briefs.listStaticBriefs(B, project.id)).toHaveLength(0);
    expect(await gen.getOutput(B, out.id)).toBeNull();
    await expect(gen.importOutput(B, job.id, { name: "x.png", data: png })).rejects.toThrow(/not found/i);
    await expect(gen.submitJob(B, brief.id, `ds-key-${stamp}-isox`)).rejects.toThrow(/not found/i);
  });
});
