"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field, FormMessage } from "@/components/forms/field";
import { authClient } from "@/lib/auth/client";

export function LoginForm() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(undefined);
    setPending(true);
    const f = new FormData(e.currentTarget);
    const { error: err } = await authClient.signIn.email({
      email: String(f.get("email") ?? "").trim(),
      password: String(f.get("password") ?? ""),
    });
    setPending(false);
    if (err) {
      return setError(
        err.status === 403 ? "Please verify your email first. Check your inbox for the link." : "Invalid email or password.",
      );
    }
    router.push("/studio");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <Field id="email" name="email" type="email" label="Email" required autoComplete="email" />
      <Field id="password" name="password" type="password" label="Password" required autoComplete="current-password" />
      {error && <FormMessage kind="error">{error}</FormMessage>}
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Logging in…" : "Log in"}
      </Button>
      <p className="text-sm">
        <Link href="/forgot-password" className="font-semibold text-brand">Forgot password?</Link>
      </p>
    </form>
  );
}
