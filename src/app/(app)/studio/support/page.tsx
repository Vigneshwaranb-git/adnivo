import type { Metadata } from "next";
import { requireStudioContext } from "@/lib/auth/session";
import { StatusNote } from "@/components/marketing/section";
import { SupportForm } from "@/components/dashboard/support-forms";
import { createSupportAction } from "@/modules/support/actions";
import { CATEGORIES, CATEGORY_LABEL, listMySupportRequests } from "@/modules/support/service";

export const metadata: Metadata = { title: "Help & support" };
const STATUS = { open: "Open", in_progress: "In progress", resolved: "Resolved" } as const;

export default async function SupportPage() {
  const { actor } = await requireStudioContext();
  const mine = await listMySupportRequests(actor);
  return (
    <div className="max-w-2xl">
      <h1 className="mt-2 font-display text-3xl font-bold text-navy">Help &amp; support</h1>
      <div className="mt-6">
        <StatusNote>
          Requests are saved to your workspace and reviewed by the team. Live chat and automatic email replies are not
          available yet. To delete your account or data, choose &ldquo;Delete my account or data&rdquo;.
        </StatusNote>
      </div>
      <div className="mt-8">
        <SupportForm action={createSupportAction} categories={CATEGORIES.map((c) => [c, CATEGORY_LABEL[c]])} />
      </div>
      <h2 className="mt-10 font-display text-xl font-semibold text-navy">Your requests</h2>
      {mine.length === 0 ? (
        <p className="mt-3 text-sm text-muted">No requests yet.</p>
      ) : (
        <ul className="mt-4 space-y-2">
          {mine.map((r) => (
            <li key={r.id} className="rounded-xl border border-border p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold text-navy">{r.subject}</p>
                <span className="rounded-full border border-border px-2 py-0.5 text-xs text-muted">{STATUS[r.status]}</span>
              </div>
              <p className="text-xs text-muted">{CATEGORY_LABEL[r.category]} · {r.createdAt.toISOString().slice(0, 10)}</p>
              <p className="mt-2 whitespace-pre-wrap text-sm text-muted">{r.message}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
