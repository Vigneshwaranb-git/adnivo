"use client";
import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FormMessage } from "@/components/forms/field";
import type { FormState } from "@/modules/users/actions";

type Action = (prev: FormState, fd: FormData) => Promise<FormState>;
const box = "mt-1 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm text-navy";

export function SupportForm({ action, categories }: { action: Action; categories: [string, string][] }) {
  const [state, formAction, pending] = useActionState(action, {});
  const fe = state.fieldErrors ?? {};
  return (
    <form key={state.saved ? "sent" : "form"} action={formAction} className="space-y-4">
      <div>
        <label htmlFor="category" className="block text-sm font-medium text-navy">Category</label>
        <select id="category" name="category" defaultValue="general" className={box}>
          {categories.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        {fe.category && <p role="alert" className="mt-1 text-sm text-red-700">{fe.category}</p>}
      </div>
      <Field id="subject" name="subject" label="Subject" error={fe.subject} required maxLength={120} />
      <div>
        <label htmlFor="message" className="block text-sm font-medium text-navy">How can we help?</label>
        <textarea id="message" name="message" rows={6} maxLength={4000} className={box} />
        {fe.message && <p role="alert" className="mt-1 text-sm text-red-700">{fe.message}</p>}
      </div>
      {state.saved && !pending && <FormMessage kind="success">Your request was saved. We will reply to your account email once a support channel is connected; check the status below.</FormMessage>}
      {state.error && <FormMessage kind="error">{state.error}</FormMessage>}
      <Button type="submit" disabled={pending}>{pending ? "Sending…" : "Submit request"}</Button>
    </form>
  );
}

export function CreditAdjustForm({ action }: { action: Action }) {
  const [state, formAction, pending] = useActionState(action, {});
  const [amount, setAmount] = useState("");
  return (
    <form action={formAction} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field id="amount" name="amount" type="number" label="Credits to add (negative to remove)" value={amount} onChange={(e) => setAmount(e.target.value)} required />
        <Field id="reason" name="reason" label="Reason (recorded in the audit log)" required maxLength={200} />
      </div>
      <label className="flex items-start gap-2 text-sm text-muted">
        <input type="checkbox" name="confirm" className="mt-1" />
        <span>I confirm this manual adjustment{amount ? ` of ${amount} credits` : ""} is correct. It is permanent and audited.</span>
      </label>
      {state.saved && !pending && <FormMessage kind="success">Adjustment recorded.</FormMessage>}
      {state.error && <FormMessage kind="error">{state.error}</FormMessage>}
      <Button type="submit" disabled={pending}>{pending ? "Applying…" : "Apply adjustment"}</Button>
    </form>
  );
}

export function SupportUpdateForm({ action, status, note }: { action: Action; status: string; note: string | null }) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className="mt-3 space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <label className="text-sm"><span className="sr-only">Status</span>
          <select name="status" defaultValue={status} className="rounded-lg border border-border bg-white px-2 py-1 text-sm">
            <option value="open">Open</option>
            <option value="in_progress">In progress</option>
            <option value="resolved">Resolved</option>
          </select>
        </label>
        <input name="adminNote" defaultValue={note ?? ""} placeholder="Internal note (not shown to the user)" maxLength={2000} className="grow rounded-lg border border-border bg-white px-2 py-1 text-sm" />
        <Button type="submit" variant="secondary" disabled={pending}>{pending ? "Saving…" : "Save"}</Button>
      </div>
      {state.saved && !pending && <p role="status" className="text-xs text-green-800">Saved.</p>}
      {state.error && <p role="alert" className="text-xs text-red-700">{state.error}</p>}
    </form>
  );
}
