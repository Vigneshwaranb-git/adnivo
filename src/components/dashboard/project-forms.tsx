"use client";
import { useActionState, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Field, FormMessage } from "@/components/forms/field";
import type { FormState } from "@/modules/users/actions";

type Action = (prev: FormState, fd: FormData) => Promise<FormState>;

export function ProjectForm({
  action,
  submitLabel,
  defaults,
  showType = false,
  disabled = false,
}: {
  action: Action;
  submitLabel: string;
  defaults?: { name?: string; description?: string | null; type?: string };
  showType?: boolean;
  disabled?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const fe = state.fieldErrors ?? {};
  return (
    <form action={formAction} className="space-y-4">
      <Field id="name" name="name" label="Project name" defaultValue={defaults?.name} error={fe.name} required maxLength={120} disabled={disabled} />
      <div>
        <label htmlFor="description" className="block text-sm font-medium text-navy">Description (optional)</label>
        <textarea id="description" name="description" rows={3} maxLength={1000} defaultValue={defaults?.description ?? ""} disabled={disabled} className="mt-1 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm" />
        {fe.description && <p role="alert" className="mt-1 text-sm text-red-700">{fe.description}</p>}
      </div>
      {showType && (
        <fieldset>
          <legend className="text-sm font-medium text-navy">Project type</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            {[
              ["video", "Video ad", "Adnivo Motion"],
              ["static", "Static ad", "Adnivo Design"],
              ["campaign", "Campaign", "Video and static together"],
            ].map(([v, l, d]) => (
              <label key={v} className="cursor-pointer rounded-xl border border-border p-3 text-sm has-[:checked]:border-brand has-[:checked]:bg-brand-soft">
                <input type="radio" name="type" value={v} defaultChecked={defaults?.type === v} required className="sr-only" />
                <span className="block font-semibold text-navy">{l}</span>
                <span className="block text-xs text-muted">{d}</span>
              </label>
            ))}
          </div>
          {fe.type && <p role="alert" className="mt-1 text-sm text-red-700">{fe.type}</p>}
        </fieldset>
      )}
      {state.saved && !pending && <FormMessage kind="success">Saved.</FormMessage>}
      {state.error && <FormMessage kind="error">{state.error}</FormMessage>}
      <Button type="submit" disabled={pending || disabled}>{pending ? "Saving…" : submitLabel}</Button>
    </form>
  );
}

export function ProjectDangerZone({
  archived,
  canDelete,
  canWrite,
  onArchive,
  onDelete,
}: {
  archived: boolean;
  canDelete: boolean;
  canWrite: boolean;
  onArchive: () => Promise<FormState>;
  onDelete: () => Promise<FormState>;
}) {
  const [error, setError] = useState<string>();
  const [confirming, setConfirming] = useState(false);
  const [pending, start] = useTransition();

  const run = (fn: () => Promise<FormState>) =>
    start(async () => {
      setError(undefined);
      const r = await fn();
      if (r?.error) setError(r.error);
      setConfirming(false);
    });

  return (
    <div className="space-y-3">
      {error && <FormMessage kind="error">{error}</FormMessage>}
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" disabled={pending || !canWrite} onClick={() => run(onArchive)}>
          {archived ? "Restore project" : "Archive project"}
        </Button>
        {canDelete && !confirming && (
          <Button variant="secondary" className="text-red-700" onClick={() => setConfirming(true)}>
            Delete project…
          </Button>
        )}
      </div>
      {!canWrite && <p className="text-sm text-muted">You have view-only access to this workspace.</p>}
      {confirming && (
        <div role="alertdialog" aria-label="Confirm delete" className="rounded-xl border border-red-300 bg-red-50 p-4">
          <p className="text-sm text-red-900">This permanently deletes the project and cannot be undone.</p>
          <div className="mt-3 flex gap-2">
            <Button disabled={pending} className="bg-red-700 hover:bg-red-800" onClick={() => run(onDelete)}>
              {pending ? "Deleting…" : "Yes, delete permanently"}
            </Button>
            <Button variant="ghost" onClick={() => setConfirming(false)}>Cancel</Button>
          </div>
        </div>
      )}
    </div>
  );
}
