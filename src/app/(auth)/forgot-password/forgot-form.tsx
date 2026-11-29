"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FormMessage } from "@/components/forms/field";
import { authClient } from "@/lib/auth/client";

export function ForgotForm() {
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string>();

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError(undefined);
    const f = new FormData(e.currentTarget);
    const { error: err } = await authClient.requestPasswordReset({
      email: String(f.get("email") ?? "").trim(),
      redirectTo: "/reset-password",
    });
    setPending(false);
    if (err && err.status === 429) return setError("Too many requests. Please try again later.");
    setSent(true); // same message whether or not the account exists
  }

  if (sent)
    return <FormMessage kind="success">If an account exists for that email, a reset link has been sent.</FormMessage>;

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <Field id="email" name="email" type="email" label="Email" required autoComplete="email" />
      {error && <FormMessage kind="error">{error}</FormMessage>}
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Sending…" : "Send reset link"}
      </Button>
    </form>
  );
}
