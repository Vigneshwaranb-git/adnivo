import "server-only";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { deleteObject, putObject } from "@/lib/storage/local";
import { MAX_VIDEO_BYTES, safeDisplayName, sniffVideo } from "@/lib/storage/sniff";
import { ForbiddenError, canWrite, type ActorContext } from "@/modules/workspaces/permissions";
import { getVideoProvider } from "@/modules/providers/manual-handoff-video";
import type { VideoProvider } from "@/modules/providers/types";
import { assertTransition, type JobStatus } from "./state-machine";

const j = schema.generationJobs;
const ACTIVE: JobStatus[] = ["queued", "processing", "needs_user_action"];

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

async function setProjectStatus(ctx: ActorContext, projectId: string, status: "draft" | "processing" | "completed" | "failed") {
  await db()
    .update(schema.projects)
    .set({ status, updatedAt: new Date() })
    .where(and(eq(schema.projects.id, projectId), eq(schema.projects.workspaceId, ctx.workspaceId)));
}

export async function listJobs(ctx: ActorContext, projectId: string) {
  return db()
    .select()
    .from(j)
    .where(and(eq(j.workspaceId, ctx.workspaceId), eq(j.projectId, projectId)))
    .orderBy(desc(j.createdAt));
}

export async function getJob(ctx: ActorContext, jobId: string) {
  const [row] = await db().select().from(j).where(and(eq(j.id, jobId), eq(j.workspaceId, ctx.workspaceId))).limit(1);
  return row ?? null;
}

export async function listOutputs(ctx: ActorContext, projectId: string) {
  return db()
    .select()
    .from(schema.creativeOutputs)
    .where(and(eq(schema.creativeOutputs.workspaceId, ctx.workspaceId), eq(schema.creativeOutputs.projectId, projectId)))
    .orderBy(desc(schema.creativeOutputs.createdAt));
}

export async function getOutput(ctx: ActorContext, outputId: string) {
  const [row] = await db()
    .select()
    .from(schema.creativeOutputs)
    .where(and(eq(schema.creativeOutputs.id, outputId), eq(schema.creativeOutputs.workspaceId, ctx.workspaceId)))
    .limit(1);
  return row ?? null;
}

/**
 * Submit an approved brief. Idempotent per (workspace, idempotencyKey). The job is persisted BEFORE the provider is called.
 * Credits are not yet reserved: the credit ledger arrives in the billing phase.
 */
export async function submitVideoJob(
  ctx: ActorContext,
  briefId: string,
  idempotencyKey: string,
  provider: VideoProvider = getVideoProvider("manual_handoff"),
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

  const [active] = await db()
    .select({ id: j.id })
    .from(j)
    .where(and(eq(j.workspaceId, ctx.workspaceId), eq(j.projectId, brief.projectId), inArray(j.status, ACTIVE)))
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
        providerKey: provider.key,
        jobType: "video_ad",
        idempotencyKey,
        inputMetadata: { briefVersion: brief.version },
      })
      .returning();
  } catch {
    // Lost a race on the unique idempotency key: return the winner.
    const [again] = await db()
      .select()
      .from(j)
      .where(and(eq(j.workspaceId, ctx.workspaceId), eq(j.idempotencyKey, idempotencyKey)))
      .limit(1);
    if (again) return again;
    throw new JobError("Could not create the job.");
  }
  await audit(ctx, "job.created", job.id, { provider: provider.key });

  try {
    const res = await provider.submit({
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
  } catch (e) {
    // Provider diagnostics stay in server logs; users only see a safe message.
    console.error("[generation] provider submit failed", provider.key, e instanceof Error ? e.name : "unknown");
    job = await transition(ctx, job.id, "queued", "failed", {
      errorCode: "provider_error",
      safeErrorMessage: "The provider could not accept this job. You can retry.",
    });
    await setProjectStatus(ctx, brief.projectId, "failed");
  }
  return job;
}

export async function cancelJob(ctx: ActorContext, jobId: string) {
  if (!canWrite(ctx.role)) throw new ForbiddenError();
  const job = await getJob(ctx, jobId);
  if (!job) throw new JobError("Job not found.");
  if (!ACTIVE.includes(job.status)) throw new JobError("This job can no longer be cancelled.");
  const row = await transition(ctx, job.id, job.status, "cancelled");
  await setProjectStatus(ctx, job.projectId, "draft");
  await audit(ctx, "job.cancelled", job.id);
  return row;
}

/** Retry a failed job: creates a NEW job (new attempt) from the same approved brief, idempotently. */
export async function retryJob(ctx: ActorContext, failedJobId: string, idempotencyKey: string, provider?: VideoProvider) {
  if (!canWrite(ctx.role)) throw new ForbiddenError();
  const job = await getJob(ctx, failedJobId);
  if (!job) throw new JobError("Job not found.");
  if (job.status !== "failed") throw new JobError("Only failed jobs can be retried.");
  return submitVideoJob(ctx, job.briefId, idempotencyKey, provider);
}

/** Attach the user's finished video to a job awaiting action. Labelled user_uploaded, never provider_generated. */
export async function importVideo(ctx: ActorContext, jobId: string, file: { name: string; data: Buffer }) {
  if (!canWrite(ctx.role)) throw new ForbiddenError();
  const job = await getJob(ctx, jobId);
  if (!job) throw new JobError("Job not found.");
  if (job.status !== "needs_user_action") throw new JobError("This job is not waiting for a video.");
  if (file.data.length === 0) throw new JobError("The file is empty.");
  if (file.data.length > MAX_VIDEO_BYTES) throw new JobError("The file is larger than 100 MB.");
  const kind = sniffVideo(file.data.subarray(0, 16));
  if (!kind) throw new JobError("Unsupported file. Upload an MP4, MOV or WebM video.");

  const stored = await putObject(ctx.workspaceId, kind.ext, file.data);
  try {
    const [output] = await db().transaction(async (tx) => {
      const [done] = await tx
        .update(j)
        .set({ status: "completed", completedAt: new Date(), updatedAt: new Date() })
        .where(and(eq(j.id, job.id), eq(j.workspaceId, ctx.workspaceId), eq(j.status, "needs_user_action")))
        .returning({ id: j.id });
      if (!done) throw new JobError("The job changed state; refresh and try again.");
      const rows = await tx
        .insert(schema.creativeOutputs)
        .values({
          projectId: job.projectId,
          generationJobId: job.id,
          workspaceId: ctx.workspaceId,
          createdBy: ctx.userId,
          outputType: "video",
          storageKey: stored.key,
          sourceType: "user_uploaded",
          originalFilename: safeDisplayName(file.name, kind.ext),
          mimeType: kind.mime,
          sizeBytes: file.data.length,
          checksum: stored.checksum,
          metadata: { provider: job.providerKey },
        })
        .returning();
      await tx
        .update(schema.projects)
        .set({ status: "completed", updatedAt: new Date() })
        .where(and(eq(schema.projects.id, job.projectId), eq(schema.projects.workspaceId, ctx.workspaceId)));
      return rows;
    });
    await audit(ctx, "output.imported", output.id, { source: "user_uploaded" });
    return output;
  } catch (e) {
    await deleteObject(stored.key);
    throw e;
  }
}
