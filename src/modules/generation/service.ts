import "server-only";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { deleteObject, putObject } from "@/lib/storage/local";
import { MAX_IMAGE_BYTES, MAX_VIDEO_BYTES, safeDisplayName, sniffImage, sniffVideo } from "@/lib/storage/sniff";
import { ForbiddenError, canWrite, type ActorContext } from "@/modules/workspaces/permissions";
import { getVideoProvider } from "@/modules/providers/manual-handoff-video";
import { getStaticProvider } from "@/modules/providers/manual-handoff-static";
import type { AnyCreativeProvider } from "@/modules/providers/types";
import { assertTransition, type JobStatus } from "./state-machine";
import { InsufficientCreditsError, consumeCredits, hasOpenReservation, releaseCredits, reserveCredits } from "@/modules/billing/credits";
import { logError } from "@/lib/logging";

const j = schema.generationJobs;
const ACTIVE: JobStatus[] = ["queued", "processing", "needs_user_action"];
const JOB_TYPE = { video: "video_ad", static: "static_ad" } as const;

export class JobError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "JobError";
  }
}

async function audit(ctx: ActorContext, action: string, id: string, metadata?: Record<string, unknown>) {
  await db().insert(schema.auditLogs).values({
    workspaceId: ctx.workspaceId,
    actorUserId: ctx.userId,
    action,
    resourceType: "generation_job",
    resourceId: id,
    metadata,
  });
}

/** Atomic compare-and-set transition: only succeeds if the job is still in `from`. */
async function transition(
  ctx: ActorContext,
  jobId: string,
  from: JobStatus,
  to: JobStatus,
  extra: Partial<typeof j.$inferInsert> = {},
) {
  assertTransition(from, to);
  const now = new Date();
  const [row] = await db()
    .update(j)
    .set({
      status: to,
      updatedAt: now,
      ...(to === "completed" || to === "failed" || to === "cancelled" ? { completedAt: now } : {}),
      ...extra,
    })
    .where(and(eq(j.id, jobId), eq(j.workspaceId, ctx.workspaceId), eq(j.status, from)))
    .returning();
  if (!row) throw new JobError("The job changed state; refresh and try again.");
  return row;
}

async function setProjectStatus(
  ctx: ActorContext,
  projectId: string,
  status: "draft" | "processing" | "review" | "completed" | "failed",
) {
  await db()
    .update(schema.projects)
    .set({ status, updatedAt: new Date() })
    .where(and(eq(schema.projects.id, projectId), eq(schema.projects.workspaceId, ctx.workspaceId)));
}

export async function listJobs(ctx: ActorContext, projectId: string, kind?: "video" | "static") {
  return db()
    .select()
    .from(j)
    .where(
      and(
        eq(j.workspaceId, ctx.workspaceId),
        eq(j.projectId, projectId),
        ...(kind ? [eq(j.jobType, JOB_TYPE[kind])] : []),
      ),
    )
    .orderBy(desc(j.createdAt));
}

export async function getJob(ctx: ActorContext, jobId: string) {
  const [row] = await db().select().from(j).where(and(eq(j.id, jobId), eq(j.workspaceId, ctx.workspaceId))).limit(1);
  return row ?? null;
}

export async function listOutputs(ctx: ActorContext, projectId: string, kind?: "video" | "static") {
  const o = schema.creativeOutputs;
  return db()
    .select()
    .from(o)
    .where(and(eq(o.workspaceId, ctx.workspaceId), eq(o.projectId, projectId), ...(kind ? [eq(o.outputType, kind)] : [])))
    .orderBy(desc(o.createdAt));
}

export async function getOutput(ctx: ActorContext, outputId: string) {
  const o = schema.creativeOutputs;
  const [row] = await db()
    .select()
    .from(o)
    .where(and(eq(o.id, outputId), eq(o.workspaceId, ctx.workspaceId)))
    .limit(1);
  return row ?? null;
}

/**
 * Submit an approved brief (video or static). Idempotent per (workspace, idempotencyKey). The job is persisted
 * BEFORE the provider is called. Credits are not yet reserved: the credit ledger arrives with billing.
 */
export async function submitJob(
  ctx: ActorContext,
  briefId: string,
  idempotencyKey: string,
  provider?: AnyCreativeProvider,
) {
  if (!canWrite(ctx.role)) throw new ForbiddenError();
  if (!/^[\w-]{8,100}$/.test(idempotencyKey)) throw new JobError("Invalid request key.");

  const [existing] = await db()
    .select()
    .from(j)
    .where(and(eq(j.workspaceId, ctx.workspaceId), eq(j.idempotencyKey, idempotencyKey)))
    .limit(1);
  if (existing) return existing;

  const [brief] = await db()
    .select()
    .from(schema.creativeBriefs)
    .where(and(eq(schema.creativeBriefs.id, briefId), eq(schema.creativeBriefs.workspaceId, ctx.workspaceId)))
    .limit(1);
  if (!brief) throw new JobError("Brief not found.");
  if (brief.status !== "approved") throw new JobError("Approve the brief before continuing.");

  const kind = brief.creativeType;
  const jobType = JOB_TYPE[kind];
  const prov = provider ?? (kind === "video" ? getVideoProvider("manual_handoff") : getStaticProvider("manual_handoff"));

  // One active job per project PER creative type (a campaign can run a video and a static job side by side).
  const [active] = await db()
    .select({ id: j.id })
    .from(j)
    .where(
      and(
        eq(j.workspaceId, ctx.workspaceId),
        eq(j.projectId, brief.projectId),
        eq(j.jobType, jobType),
        inArray(j.status, ACTIVE),
      ),
    )
    .limit(1);
  if (active) throw new JobError("This project already has a job in progress.");

  let job;
  try {
    [job] = await db()
      .insert(j)
      .values({
        projectId: brief.projectId,
        briefId: brief.id,
        workspaceId: ctx.workspaceId,
        requestedBy: ctx.userId,
        providerKey: prov.key,
        jobType,
        idempotencyKey,
        inputMetadata: { briefVersion: brief.version },
      })
      .returning();
  } catch {
    const [again] = await db()
      .select()
      .from(j)
      .where(and(eq(j.workspaceId, ctx.workspaceId), eq(j.idempotencyKey, idempotencyKey)))
      .limit(1);
    if (again) return again;
    throw new JobError("Could not create the job.");
  }
  await audit(ctx, "job.created", job.id, { provider: prov.key, jobType });

  // Reserve credits atomically BEFORE the billable provider call. Free providers (cost 0) reserve nothing.
  const cost = prov.creditCost?.(jobType) ?? 0;
  const ref = { type: "generation_job", id: job.id };
  if (cost > 0) {
    try {
      await reserveCredits(ctx.workspaceId, cost, ref, ctx.userId);
    } catch (e) {
      if (!(e instanceof InsufficientCreditsError)) throw e;
      return transition(ctx, job.id, "queued", "failed", {
        errorCode: "insufficient_credits",
        safeErrorMessage: "Not enough credits for this job. Add credits or upgrade your plan, then try again.",
      });
    }
  }

  try {
    const res = await prov.submit({
      workspaceId: ctx.workspaceId,
      projectId: brief.projectId,
      briefId: brief.id,
      idempotencyKey,
    });
    job = await transition(ctx, job.id, "queued", res.status, {
      providerJobId: res.providerJobId,
      startedAt: new Date(),
      outputMetadata: res.safeMessage ? { message: res.safeMessage } : null,
    });
    if (res.status !== "failed") await setProjectStatus(ctx, brief.projectId, "processing");
    else if (cost > 0) await releaseCredits(ctx.workspaceId, ref, ctx.userId);
  } catch (e) {
    // Provider diagnostics stay in server logs; users only see a safe message.
    logError("generation.provider_submit_failed", e, { provider: prov.key });
    job = await transition(ctx, job.id, "queued", "failed", {
      errorCode: "provider_error",
      safeErrorMessage: "The provider could not accept this job. You can retry.",
    });
    await setProjectStatus(ctx, brief.projectId, "failed");
    if (cost > 0 && (await hasOpenReservation(ctx.workspaceId, ref))) await releaseCredits(ctx.workspaceId, ref, ctx.userId);
  }
  return job;
}

export const submitVideoJob = submitJob;

export async function cancelJob(ctx: ActorContext, jobId: string) {
  if (!canWrite(ctx.role)) throw new ForbiddenError();
  const job = await getJob(ctx, jobId);
  if (!job) throw new JobError("Job not found.");
  if (!ACTIVE.includes(job.status)) throw new JobError("This job can no longer be cancelled.");
  const row = await transition(ctx, job.id, job.status, "cancelled");
  await setProjectStatus(ctx, job.projectId, "draft");
  const ref = { type: "generation_job", id: job.id };
  if (await hasOpenReservation(ctx.workspaceId, ref)) await releaseCredits(ctx.workspaceId, ref, ctx.userId);
  await audit(ctx, "job.cancelled", job.id);
  return row;
}

/** Retry a failed job: creates a NEW job (new attempt) from the same approved brief, idempotently. */
export async function retryJob(ctx: ActorContext, failedJobId: string, idempotencyKey: string, provider?: AnyCreativeProvider) {
  if (!canWrite(ctx.role)) throw new ForbiddenError();
  const job = await getJob(ctx, failedJobId);
  if (!job) throw new JobError("Job not found.");
  if (job.status !== "failed") throw new JobError("Only failed jobs can be retried.");
  return submitJob(ctx, job.briefId, idempotencyKey, provider);
}

/**
 * Attach the user's finished creative (video or image, by job type) to a job awaiting action.
 * Always labelled user_uploaded, never provider_generated.
 */
export async function importOutput(ctx: ActorContext, jobId: string, file: { name: string; data: Buffer }) {
  if (!canWrite(ctx.role)) throw new ForbiddenError();
  const job = await getJob(ctx, jobId);
  if (!job) throw new JobError("Job not found.");
  if (job.status !== "needs_user_action") throw new JobError("This job is not waiting for a file.");
  if (file.data.length === 0) throw new JobError("The file is empty.");

  const kind = job.jobType === JOB_TYPE.static ? "static" : "video";
  let mime: string;
  let ext: string;
  if (kind === "video") {
    if (file.data.length > MAX_VIDEO_BYTES) throw new JobError("The file is larger than 100 MB.");
    const s = sniffVideo(file.data.subarray(0, 16));
    if (!s) throw new JobError("Unsupported file. Upload an MP4, MOV or WebM video.");
    ({ mime, ext } = s);
  } else {
    if (file.data.length > MAX_IMAGE_BYTES) throw new JobError("The file is larger than 25 MB.");
    const s = sniffImage(file.data.subarray(0, 16));
    if (!s) throw new JobError("Unsupported file. Upload a PNG, JPG or WebP image.");
    ({ mime, ext } = s);
  }

  const stored = await putObject(ctx.workspaceId, ext, file.data);
  try {
    const output = await db().transaction(async (tx) => {
      const [done] = await tx
        .update(j)
        .set({ status: "completed", completedAt: new Date(), updatedAt: new Date() })
        .where(and(eq(j.id, job.id), eq(j.workspaceId, ctx.workspaceId), eq(j.status, "needs_user_action")))
        .returning({ id: j.id });
      if (!done) throw new JobError("The job changed state; refresh and try again.");
      const [row] = await tx
        .insert(schema.creativeOutputs)
        .values({
          projectId: job.projectId,
          generationJobId: job.id,
          workspaceId: ctx.workspaceId,
          createdBy: ctx.userId,
          outputType: kind,
          storageKey: stored.key,
          sourceType: "user_uploaded",
          originalFilename: safeDisplayName(file.name, ext),
          mimeType: mime,
          sizeBytes: file.data.length,
          checksum: stored.checksum,
          metadata: { provider: job.providerKey },
        })
        .returning();

      // A campaign is only "completed" once it has both a video and a static output; until then it is "review".
      const [project] = await tx
        .select({ type: schema.projects.type })
        .from(schema.projects)
        .where(and(eq(schema.projects.id, job.projectId), eq(schema.projects.workspaceId, ctx.workspaceId)))
        .limit(1);
      let next: "completed" | "review" = "completed";
      if (project?.type === "campaign") {
        const types = await tx
          .selectDistinct({ t: schema.creativeOutputs.outputType })
          .from(schema.creativeOutputs)
          .where(and(eq(schema.creativeOutputs.projectId, job.projectId), eq(schema.creativeOutputs.workspaceId, ctx.workspaceId)));
        if (types.length < 2) next = "review";
      }
      await tx
        .update(schema.projects)
        .set({ status: next, updatedAt: new Date() })
        .where(and(eq(schema.projects.id, job.projectId), eq(schema.projects.workspaceId, ctx.workspaceId)));
      return row;
    });
    // Confirmed successful billable operation: finalise any reservation (no-op for free providers).
    const ref = { type: "generation_job", id: job.id };
    if (await hasOpenReservation(ctx.workspaceId, ref)) await consumeCredits(ctx.workspaceId, ref, ctx.userId);
    await audit(ctx, "output.imported", output.id, { source: "user_uploaded", kind });
    return output;
  } catch (e) {
    await deleteObject(stored.key);
    throw e;
  }
}

export const importVideo = importOutput;
