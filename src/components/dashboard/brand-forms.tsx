"use client";
import { useActionState, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field, FormMessage } from "@/components/forms/field";
import type { FormState } from "@/modules/users/actions";

type Action = (prev: FormState, fd: FormData) => Promise<FormState>;
const box = "mt-1 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm text-navy";

type Defaults = {
  name?: string;
  primaryColour?: string;
  secondaryColour?: string;
  headingFont?: string;
  bodyFont?: string;
  brandVoice?: string | null;
  brandGuidelines?: string | null;
  defaultCta?: string | null;
  productDetails?: string | null;
};

function Swatch({ value }: { value?: string }) {
  const ok = value && /^#[0-9a-fA-F]{6}$/.test(value);
  return <span aria-hidden="true" className="mt-7 inline-block h-9 w-9 shrink-0 rounded-lg border border-border" style={{ background: ok ? value : "transparent" }} />;
}

function Area({ id, label, value, rows = 3, error, disabled }: { id: string; label: string; value?: string | null; rows?: number; error?: string; disabled: boolean }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-navy">{label}</label>
      <textarea id={id} name={id} rows={rows} defaultValue={value ?? ""} disabled={disabled} className={box} />
      {error && <p role="alert" className="mt-1 text-sm text-red-700">{error}</p>}
    </div>
  );
}

export function BrandKitForm({ action, submitLabel, defaults = {}, disabled = false }: { action: Action; submitLabel: string; defaults?: Defaults; disabled?: boolean }) {
  const [state, formAction, pending] = useActionState(action, {});
  const [primary, setPrimary] = useState(defaults.primaryColour ?? "");
  const [secondary, setSecondary] = useState(defaults.secondaryColour ?? "");
  const fe = state.fieldErrors ?? {};
  return (
    <form action={formAction} className="space-y-5">
      <Field id="name" name="name" label="Brand kit name" defaultValue={defaults.name} error={fe.name} required maxLength={80} disabled={disabled} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex gap-2">
          <div className="grow"><Field id="primaryColour" name="primaryColour" label="Primary colour (hex)" value={primary} onChange={(e) => setPrimary(e.target.value)} placeholder="#5B46F0" error={fe.primaryColour} maxLength={7} disabled={disabled} /></div>
          <Swatch value={primary} />
        </div>
        <div className="flex gap-2">
          <div className="grow"><Field id="secondaryColour" name="secondaryColour" label="Secondary colour (hex)" value={secondary} onChange={(e) => setSecondary(e.target.value)} placeholder="#111426" error={fe.secondaryColour} maxLength={7} disabled={disabled} /></div>
          <Swatch value={secondary} />
        </div>
        <Field id="headingFont" name="headingFont" label="Heading font" defaultValue={defaults.headingFont} error={fe.headingFont} maxLength={60} disabled={disabled} />
        <Field id="bodyFont" name="bodyFont" label="Body font" defaultValue={defaults.bodyFont} error={fe.bodyFont} maxLength={60} disabled={disabled} />
      </div>
      <Field id="defaultCta" name="defaultCta" label="Default call to action" defaultValue={defaults.defaultCta ?? ""} error={fe.defaultCta} maxLength={60} disabled={disabled} />
      <Area id="brandVoice" label="Brand voice" value={defaults.brandVoice} rows={2} error={fe.brandVoice} disabled={disabled} />
      <Area id="brandGuidelines" label="Style notes and guidelines" value={defaults.brandGuidelines} rows={4} error={fe.brandGuidelines} disabled={disabled} />
      <Area id="productDetails" label="Reusable product details" value={defaults.productDetails} rows={4} error={fe.productDetails} disabled={disabled} />
      {state.saved && !pending && <FormMessage kind="success">Saved.</FormMessage>}
      {state.error && <FormMessage kind="error">{state.error}</FormMessage>}
      <Button type="submit" disabled={pending || disabled}>{pending ? "Saving…" : submitLabel}</Button>
    </form>
  );
}

export function LogoUpload({ kitId, canWrite }: { kitId: string; canWrite: boolean }) {
  const router = useRouter();
  const ref = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function upload(e: React.FormEvent) {
    e.preventDefault();
    const file = ref.current?.files?.[0];
    if (!file) return setError("Choose an image file.");
    if (file.size > 5 * 1024 * 1024) return setError("The logo is larger than 5 MB.");
    setBusy(true);
    setError(undefined);
    const fd = new FormData();
    fd.set("file", file);
    const res = await fetch(`/api/brands/${kitId}/logo`, { method: "POST", body: fd });
    setBusy(false);
    if (!res.ok) return setError(((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? "Upload failed.");
    if (ref.current) ref.current.value = "";
    router.refresh();
  }

  if (!canWrite) return <p className="text-sm text-muted">You have view-only access.</p>;
  return (
    <form onSubmit={upload} className="space-y-2">
      <label htmlFor="logo-file" className="block text-sm font-medium text-navy">Upload a logo (PNG, JPG or WebP, up to 5 MB)</label>
      <input ref={ref} id="logo-file" type="file" accept="image/png,image/jpeg,image/webp" className="block text-sm" />
      {error && <FormMessage kind="error">{error}</FormMessage>}
      <Button type="submit" variant="secondary" disabled={busy}>{busy ? "Uploading…" : "Upload logo"}</Button>
    </form>
  );
}

export function KitActions({
  isDefault,
  canWrite,
  canDelete,
  onDefault,
  onDelete,
}: {
  isDefault: boolean;
  canWrite: boolean;
  canDelete: boolean;
  onDefault: () => Promise<FormState>;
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
        {isDefault ? (
          <span className="rounded-lg bg-brand-soft px-3 py-2 text-sm font-semibold text-navy">Default brand kit</span>
        ) : (
          <Button variant="secondary" disabled={pending || !canWrite} onClick={() => run(onDefault)}>Make default</Button>
        )}
        {canDelete && !confirming && <Button variant="secondary" className="text-red-700" onClick={() => setConfirming(true)}>Delete brand kit…</Button>}
      </div>
      {confirming && (
        <div role="alertdialog" aria-label="Confirm delete" className="rounded-xl border border-red-300 bg-red-50 p-4">
          <p className="text-sm text-red-900">This permanently deletes the brand kit and its logo. Existing briefs are not changed.</p>
          <div className="mt-3 flex gap-2">
            <Button disabled={pending} className="bg-red-700 hover:bg-red-800" onClick={() => run(onDelete)}>{pending ? "Deleting…" : "Yes, delete permanently"}</Button>
            <Button variant="ghost" onClick={() => setConfirming(false)}>Cancel</Button>
          </div>
        </div>
      )}
    </div>
  );
}

export function DeleteOutput({ onDelete }: { onDelete: () => Promise<FormState> }) {
  const [error, setError] = useState<string>();
  const [confirming, setConfirming] = useState(false);
  const [pending, start] = useTransition();
  return (
    <div className="space-y-3">
      {error && <FormMessage kind="error">{error}</FormMessage>}
      {!confirming ? (
        <Button variant="secondary" className="text-red-700" onClick={() => setConfirming(true)}>Delete…</Button>
      ) : (
        <div role="alertdialog" aria-label="Confirm delete" className="rounded-xl border border-red-300 bg-red-50 p-4">
          <p className="text-sm text-red-900">This permanently deletes the file and cannot be undone.</p>
          <div className="mt-3 flex gap-2">
            <Button disabled={pending} className="bg-red-700 hover:bg-red-800" onClick={() => start(async () => { const r = await onDelete(); if (r?.error) setError(r.error); setConfirming(false); })}>{pending ? "Deleting…" : "Yes, delete permanently"}</Button>
            <Button variant="ghost" onClick={() => setConfirming(false)}>Cancel</Button>
          </div>
        </div>
      )}
    </div>
  );
}
