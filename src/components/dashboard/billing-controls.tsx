"use client";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/forms/field";
import type { FormState } from "@/modules/users/actions";

function useRun() {
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<FormState>) =>
    start(async () => {
      setError(undefined);
      const r = await fn(); // successful redirects never resolve here
      if (r?.error) setError(r.error);
    });
  return { error, pending, run };
}

export function PlanButton({ label, onClick, disabled }: { label: string; onClick: () => Promise<FormState>; disabled?: boolean }) {
  const { error, pending, run } = useRun();
  return (
    <div className="space-y-2">
      <Button disabled={pending || disabled} onClick={() => run(onClick)}>{pending ? "Please wait…" : label}</Button>
      {error && <FormMessage kind="error">{error}</FormMessage>}
    </div>
  );
}

export function CancelControls({ cancelling, onToggle }: { cancelling: boolean; onToggle: (cancel: boolean) => Promise<FormState> }) {
  const { error, pending, run } = useRun();
  return (
    <div className="space-y-2">
      <Button variant="secondary" disabled={pending} onClick={() => run(() => onToggle(!cancelling))}>
        {cancelling ? "Keep my plan" : "Cancel at period end"}
      </Button>
      {error && <FormMessage kind="error">{error}</FormMessage>}
    </div>
  );
}

export function SandboxCheckout({ onComplete }: { onComplete: (outcome: "success" | "failure") => Promise<FormState> }) {
  const { error, pending, run } = useRun();
  return (
    <div className="space-y-3">
      {error && <FormMessage kind="error">{error}</FormMessage>}
      <div className="flex flex-wrap gap-2">
        <Button disabled={pending} onClick={() => run(() => onComplete("success"))}>Simulate successful payment</Button>
        <Button variant="secondary" disabled={pending} onClick={() => run(() => onComplete("failure"))}>Simulate failed payment</Button>
      </div>
    </div>
  );
}
