"use client";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FormMessage } from "./field";
import type { FormState } from "@/modules/users/actions";

const USE_CASES: [string, string][] = [
  ["entrepreneur", "Entrepreneur / founder"],
  ["creator", "Creator / influencer"],
  ["small_business", "Small or medium business"],
  ["ecommerce", "E-commerce / D2C"],
  ["agency", "Freelancer / agency"],
  ["team", "Larger team"],
];

export function ProfileForm({
  action,
  submitLabel,
  defaults,
}: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  submitLabel: string;
  defaults: { displayName: string; primaryUseCase?: string | null; industry?: string | null; preferredCurrency: string };
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const fe = state.fieldErrors ?? {};
  return (
    <form action={formAction} className="space-y-4">
      <Field id="displayName" name="displayName" label="Display / business name" defaultValue={defaults.displayName} error={fe.displayName} required maxLength={80} />
      <div>
        <label htmlFor="primaryUseCase" className="block text-sm font-medium text-navy">Primary use case</label>
        <select id="primaryUseCase" name="primaryUseCase" defaultValue={defaults.primaryUseCase ?? ""} required className="mt-1 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm">
          <option value="" disabled>Select…</option>
          {USE_CASES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        {fe.primaryUseCase && <p role="alert" className="mt-1 text-sm text-red-700">{fe.primaryUseCase}</p>}
      </div>
      <Field id="industry" name="industry" label="Industry (optional)" defaultValue={defaults.industry ?? ""} maxLength={80} />
      <div>
        <label htmlFor="preferredCurrency" className="block text-sm font-medium text-navy">Preferred currency</label>
        <select id="preferredCurrency" name="preferredCurrency" defaultValue={defaults.preferredCurrency} className="mt-1 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm">
          {["INR", "USD", "EUR", "GBP"].map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>
      {state.saved && !pending && <FormMessage kind="success">Saved.</FormMessage>}
      {state.error && <FormMessage kind="error">{state.error}</FormMessage>}
      <Button type="submit" disabled={pending}>{pending ? "Saving…" : submitLabel}</Button>
    </form>
  );
}
