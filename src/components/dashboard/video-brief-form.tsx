"use client";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FormMessage } from "@/components/forms/field";
import type { FormState } from "@/modules/users/actions";
import { ASPECT_RATIOS, DURATIONS, LANGUAGES, OBJECTIVES, PLATFORMS, TONES } from "@/modules/briefs/video-brief";

type Defaults = Partial<Record<string, string | number | undefined>>;

const cap = (s: string) => s.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
const box = "mt-1 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm text-navy";

function Select({ id, label, options, value, error, disabled }: { id: string; label: string; options: readonly (string | number)[]; value?: string | number; error?: string; disabled: boolean }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-navy">{label}</label>
      <select id={id} name={id} defaultValue={value ?? ""} required disabled={disabled} className={box}>
        <option value="" disabled>Select…</option>
        {options.map((o) => <option key={o} value={o}>{typeof o === "number" ? `${o} seconds` : cap(o)}</option>)}
      </select>
      {error && <p role="alert" className="mt-1 text-sm text-red-700">{error}</p>}
    </div>
  );
}

function Text({ id, label, value, error, disabled, rows = 3, hint }: { id: string; label: string; value?: string | number; error?: string; disabled: boolean; rows?: number; hint?: string }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-navy">{label}</label>
      {hint && <p className="text-xs text-muted">{hint}</p>}
      <textarea id={id} name={id} rows={rows} defaultValue={value ?? ""} disabled={disabled} className={box} />
      {error && <p role="alert" className="mt-1 text-sm text-red-700">{error}</p>}
    </div>
  );
}

export function VideoBriefForm({
  action,
  defaults,
  disabled,
  editsCreateNewVersion,
}: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  defaults: Defaults;
  disabled: boolean;
  editsCreateNewVersion: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const fe = state.fieldErrors ?? {};
  const d = defaults;
  return (
    <form action={formAction} className="space-y-5">
      {editsCreateNewVersion && (
        <FormMessage kind="success">
          This version is approved and locked. Saving will create a new draft version.
        </FormMessage>
      )}
      <Field id="productName" name="productName" label="Product / service name" defaultValue={String(d.productName ?? "")} error={fe.productName} required maxLength={120} disabled={disabled} />
      <Text id="description" label="Product description" value={d.description} error={fe.description} disabled={disabled} />
      <Text id="differentiators" label="Differentiators (optional)" value={d.differentiators} error={fe.differentiators} disabled={disabled} rows={2} />
      <Text id="audience" label="Target audience" value={d.audience} error={fe.audience} disabled={disabled} rows={2} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Select id="objective" label="Campaign objective" options={OBJECTIVES} value={d.objective} error={fe.objective} disabled={disabled} />
        <Select id="tone" label="Tone" options={TONES} value={d.tone} error={fe.tone} disabled={disabled} />
        <Select id="platform" label="Platform" options={PLATFORMS} value={d.platform} error={fe.platform} disabled={disabled} />
        <Select id="aspectRatio" label="Aspect ratio" options={ASPECT_RATIOS} value={d.aspectRatio} error={fe.aspectRatio} disabled={disabled} />
        <Select id="durationSeconds" label="Duration preference" options={DURATIONS} value={d.durationSeconds} error={fe.durationSeconds} disabled={disabled} />
        <Select id="language" label="Language" options={LANGUAGES} value={d.language} error={fe.language} disabled={disabled} />
      </div>
      <Field id="offer" name="offer" label="Offer / price (optional)" defaultValue={String(d.offer ?? "")} error={fe.offer} maxLength={300} disabled={disabled} />
      <Field id="keyMessage" name="keyMessage" label="Key message" defaultValue={String(d.keyMessage ?? "")} error={fe.keyMessage} required maxLength={300} disabled={disabled} />
      <Field id="cta" name="cta" label="Call to action" defaultValue={String(d.cta ?? "")} error={fe.cta} required maxLength={100} disabled={disabled} />
      <Text id="brandVoice" label="Brand voice (optional)" value={d.brandVoice} error={fe.brandVoice} disabled={disabled} rows={2} />
      <Text id="referenceNotes" label="Reference assets and notes (optional)" value={d.referenceNotes} error={fe.referenceNotes} disabled={disabled} rows={2} />

      <fieldset className="space-y-4 rounded-xl border border-border p-4">
        <legend className="px-1 text-sm font-semibold text-navy">Script and storyboard</legend>
        <p className="text-xs text-muted">
          The starter outline is a fill-in template built from your answers. It is not AI-generated. Edit it freely.
        </p>
        <Text id="script" label="Script" value={d.script} error={fe.script} disabled={disabled} rows={7} />
        <Text id="storyboard" label="Storyboard" value={d.storyboard} error={fe.storyboard} disabled={disabled} rows={7} />
      </fieldset>

      {state.saved && !pending && <FormMessage kind="success">Saved.</FormMessage>}
      {state.error && <FormMessage kind="error">{state.error}</FormMessage>}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" name="intent" value="save" disabled={pending || disabled}>{pending ? "Saving…" : "Save draft"}</Button>
        <Button type="submit" name="intent" value="outline" variant="secondary" disabled={pending || disabled}>Save and fill starter outline</Button>
      </div>
    </form>
  );
}
