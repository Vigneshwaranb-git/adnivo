import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStudioContext } from "@/lib/auth/session";
import { StatusNote } from "@/components/marketing/section";
import { VideoBriefForm } from "@/components/dashboard/video-brief-form";
import { BriefApproval, JobCard, SubmitJob } from "@/components/dashboard/job-panel";
import { approveBriefAction, cancelJobAction, retryJobAction, saveVideoBriefAction, submitJobAction } from "@/modules/briefs/actions";
import { listVideoBriefs } from "@/modules/briefs/service";
import { listJobs, listOutputs } from "@/modules/generation/service";
import { getProject } from "@/modules/projects/service";
import { briefDefaultsFromKit, getDefaultBrandKit } from "@/modules/brands/service";
import { canWrite } from "@/modules/workspaces/permissions";

export const metadata: Metadata = { title: "Video brief" };

export default async function VideoPage({ params }: { params: Promise<{ id: string }> }) {
  const { actor } = await requireStudioContext();
  const { id } = await params;
  const project = await getProject(actor, id);
  if (!project) notFound();

  if (project.type === "static") {
    return (
      <div className="max-w-2xl">
        <Link href={`/studio/projects/${id}`} className="text-sm font-semibold text-brand">← {project.name}</Link>
        <div className="mt-4"><StatusNote>Video briefs are available for video and campaign projects. Static ads arrive in a later phase.</StatusNote></div>
      </div>
    );
  }

  const [briefs, jobs, outputs] = await Promise.all([listVideoBriefs(actor, id), listJobs(actor, id, "video"), listOutputs(actor, id, "video")]);
  const latest = briefs[0];
  // A brand-new brief starts from the default brand kit (if any); existing briefs are never overwritten.
  const kit = latest ? null : await getDefaultBrandKit(actor);
  const approved = briefs.find((b) => b.status === "approved");
  const write = canWrite(actor.role);
  const activeJob = jobs.find((j) => ["queued", "processing", "needs_user_action"].includes(j.status));

  return (
    <div className="max-w-3xl">
      <Link href={`/studio/projects/${id}`} className="text-sm font-semibold text-brand">← {project.name}</Link>
      <h1 className="mt-2 font-display text-3xl font-bold text-navy">Video brief</h1>
      <p className="mt-1 text-sm text-muted">
        {latest ? `Version ${latest.version} · ${latest.status}` : "No brief yet"}
        {briefs.length > 1 && ` · ${briefs.length} versions`}
      </p>

      <div className="mt-6">
        <StatusNote>
          Adnivo does not generate videos yet. After you approve a brief, you produce the video in your preferred tool
          and import the finished file here. No Google Vids integration is active.
        </StatusNote>
      </div>

      {kit && (
        <p className="mt-6 text-sm text-muted">
          Pre-filled from your default brand kit <strong>{kit.name}</strong>. Change anything you like.
        </p>
      )}
      <h2 className="mt-10 font-display text-xl font-semibold text-navy">1. Brief, script and storyboard</h2>
      <div className="mt-4">
        <VideoBriefForm
          key={`${latest?.id ?? "new"}-${latest?.updatedAt.getTime() ?? 0}`}
          action={saveVideoBriefAction.bind(null, id)}
          defaults={(latest?.briefJson as Record<string, string | number>) ?? briefDefaultsFromKit(kit, "video")}
          disabled={!write}
          editsCreateNewVersion={latest?.status === "approved" || latest?.status === "superseded"}
        />
      </div>

      <h2 className="mt-10 font-display text-xl font-semibold text-navy">2. Approve</h2>
      <div className="mt-4">
        {latest?.status === "draft" ? (
          <BriefApproval onApprove={approveBriefAction.bind(null, id, latest.id)} disabled={!write} />
        ) : approved ? (
          <p className="text-sm text-muted">Version {approved.version} approved{approved.approvedAt ? ` on ${approved.approvedAt.toISOString().slice(0, 10)}` : ""}.</p>
        ) : (
          <p className="text-sm text-muted">Save a brief with a script and storyboard to approve it.</p>
        )}
      </div>

      <h2 className="mt-10 font-display text-xl font-semibold text-navy">3. Production</h2>
      <div className="mt-4 space-y-3">
        {approved && !activeJob && write && (
          <SubmitJob onSubmit={submitJobAction.bind(null, id, approved.id)} disabled={false} />
        )}
        {!approved && <p className="text-sm text-muted">Approve a brief to continue.</p>}
        {jobs.map((j) => (
          <JobCard
            key={j.id}
            canWrite={write}
            job={{
              id: j.id,
              status: j.status,
              providerKey: j.providerKey,
              message: (j.outputMetadata as { message?: string } | null)?.message,
              safeError: j.safeErrorMessage,
              createdAt: j.createdAt.toISOString(),
            }}
            onCancel={cancelJobAction.bind(null, id, j.id)}
            onRetry={retryJobAction.bind(null, id, j.id)}
          />
        ))}
      </div>

      <h2 className="mt-10 font-display text-xl font-semibold text-navy">4. Outputs</h2>
      <div className="mt-4">
        {outputs.length === 0 ? (
          <p className="text-sm text-muted">No videos imported yet.</p>
        ) : (
          <ul className="space-y-2">
            {outputs.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border p-4">
                <span>
                  <span className="block font-semibold text-navy">{o.originalFilename}</span>
                  <span className="block text-xs text-muted">
                    User-provided upload · {o.mimeType} · {(o.sizeBytes / 1024 / 1024).toFixed(1)} MB
                  </span>
                </span>
                <a href={`/api/outputs/${o.id}/download`} className="font-semibold text-brand">Download</a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
