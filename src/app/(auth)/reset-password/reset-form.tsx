"use client";
import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field, FormMessage } from "@/components/forms/field";
import { authClient } from "@/lib/auth/client";

export function ResetForm() {
  const token = useSearchParams().get("token");
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string>();

  if (!token)
    return <FormMessage kind="error">This reset link is invalid or has expired. Request a new one.</FormMessage>;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const newPassword = String(new FormData(e.currentTarget).get("password") ?? "");
    if (newPassword.length < 10) return setError("Password must be at least 10 characters.");
    setPending(true);
    setError(undefined);
    const { error: err } = await authClient.resetPassword({ newPassword, token: token! });
    setPending(false);
    if (err) return setError("This reset link is invalid or has expired.");
    setDone(true);
  }

  if (done)
    return (
      <FormMessage kind="success">
        Password updated. <Link href="/login" className="font-semibold underline">Log in</Link>
      </FormMessage>
    );

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <Field id="password" name="password" type="password" label="New password (min 10 characters)" required autoComplete="new-password" minLength={10} />
      {error && <FormMessage kind="error">{error}</FormMessage>}
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Saving…" : "Update password"}
      </Button>
    </form>
  );
}
