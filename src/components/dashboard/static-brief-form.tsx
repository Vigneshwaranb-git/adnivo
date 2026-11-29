"use client";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FormMessage } from "@/components/forms/field";
import type { FormState } from "@/modules/users/actions";
import { LANGUAGES, OBJECTIVES, PLATFORMS, TONES } from "@/modules/briefs/video-brief";
import { COPY_STYLES, FORMATS, FORMAT_KEYS, LAYOUTS } from "@/modules/briefs/static-brief";

type Defaults = Partial<Record<string, string | number | undefined>>;

const cap = (s: string) => s.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
const box = "mt-1 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm text-navy";

function Select({ id, label, options, value, error, disabled }: {
  id: string; label: string; options: readonly { value: string; label: string }[]; value?: string | number; error?: string; disabled: boolean;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-navy">{label}</label>
      <select id={id} name={id} defaultValue={value ?? ""} required disabled={disabled} className={box}>
        <option value="" disabled>Select…</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      {error && <p role="alert" className="mt-1 text-sm text-red-700">{error}</p>}
    </div>
  );
}

const opts = (xs: readonly string[]) => xs.map((x) => ({ value: x, label: cap(x) }));

function Text({ id, label, value, error, disabled, rows = 3 }: { id: string; label: string; value?: string | number; error?: string; disabled: boolean; rows?: number }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-navy">{label}</label>
      <textarea id={id} name={id} rows={rows} defaultValue={value ?? ""} disabled={disabled} className={box} />
      {error && <p role="alert" className="mt-1 text-sm text-red-700">{error}</p>}
    </div>
  );
}

export function StaticBriefForm({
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
  const f = (id: string, label: string, extra: { required?: boolean; max?: number; placeholder?: string } = {}) => (
    <Field id={id} name={id} label={label} defaultValue={String(d[id] ?? "")} error={fe[id]} required={extra.required} maxLength={extra.max} placeholder={extra.placeholder} disabled={disabled} />
  );
  return (
    <form action={formAction} className="space-y-5">
      {editsCreateNewVersion && (
        <FormMessage kind="success">This version is approved and locked. Saving will create a new draft version.</FormMessage>
      )}
      {f("productName", "Product / service", { required: true, max: 120 })}
      <Text id="description" label="Product description" value={d.description} error={fe.description} disabled={disabled} />
      <Text id="audience" label="Target audience" value={d.audience} error={fe.audience} disabled={disabled} rows={2} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Select id="objective" label="Campaign goal" options={opts(OBJECTIVES)} value={d.objective} error={fe.objective} disabled={disabled} />
        <Select id="tone" label="Tone" options={opts(TONES)} value={d.tone} error={fe.tone} disabled={disabled} />
        <Select id="platform" label="Platform" options={opts(PLATFORMS)} value={d.platform} error={fe.platform} disabled={disabled} />
        <Select id="format" label="Format and dimensions" options={FORMAT_KEYS.map((k) => ({ value: k, label: `${FORMATS[k].label} · ${FORMATS[k].width}×${FORMATS[k].height}` }))} value={d.format} error={fe.format} disabled={disabled} />
        <Select id="layout" label="Layout direction" options={opts(LAYOUTS)} value={d.layout} error={fe.layout} disabled={disabled} />
        <Select id="copyStyle" label="Copy style" options={opts(COPY_STYLES)} value={d.copyStyle} error={fe.copyStyle} disabled={disabled} />
        <Select id="language" label="Language" options={opts(LANGUAGES)} value={d.language} error={fe.language} disabled={disabled} />
      </div>
      {f("keyMessage", "Key message", { required: true, max: 300 })}

      <fieldset className="space-y-4 rounded-xl border border-border p-4">
        <legend className="px-1 text-sm font-semibold text-navy">Copy</legend>
        <p className="text-xs text-muted">
          &ldquo;Save and fill starter copy&rdquo; fills empty supporting copy from your description. It is a template, not AI-generated. Edit freely.
        </p>
        {f("headline", "Headline", { required: true, max: 100 })}
        <Text id="supportingCopy" label="Supporting copy" value={d.supportingCopy} error={fe.supportingCopy} disabled={disabled} rows={2} />
        {f("cta", "Call to action", { required: true, max: 60 })}
        <Text id="disclaimers" label="Required disclaimers (optional)" value={d.disclaimers} error={fe.disclaimers} disabled={disabled} rows={2} />
      </fieldset>

      <fieldset className="space-y-4 rounded-xl border border-border p-4">
        <legend className="px-1 text-sm font-semibold text-navy">Look and feel</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          {f("primaryColour", "Primary colour (hex, optional)", { max: 7, placeholder: "#5B46F0" })}
          {f("secondaryColour", "Secondary colour (hex, optional)", { max: 7, placeholder: "#111426" })}
        </div>
        {f("typography", "Typography preferences (optional)", { max: 200 })}
        <Text id="imageDirection" label="Image direction (optional)" value={d.imageDirection} error={fe.imageDirection} disabled={disabled} rows={2} />
        <Text id="referenceNotes" label="Reference assets and notes (optional)" value={d.referenceNotes} error={fe.referenceNotes} disabled={disabled} rows={2} />
      </fieldset>

      {state.saved && !pending && <FormMessage kind="success">Saved.</FormMessage>}
      {state.error && <FormMessage kind="error">{state.error}</FormMessage>}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" name="intent" value="save" disabled={pending || disabled}>{pending ? "Saving…" : "Save draft"}</Button>
        <Button type="submit" name="intent" value="outline" variant="secondary" disabled={pending || disabled}>Save and fill starter copy</Button>
      </div>
    </form>
  );
}
