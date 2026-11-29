"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FormMessage } from "@/components/forms/field";
import { authClient } from "@/lib/auth/client";

export function SignupForm({ emailDelivered }: { emailDelivered: boolean }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const [done, setDone] = useState<string>();

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(undefined);
    const f = new FormData(e.currentTarget);
    const password = String(f.get("password") ?? "");
    if (password.length < 10) return setError("Password must be at least 10 characters.");
    if (!f.get("terms")) return setError("Please accept the draft terms and privacy policy to continue.");
    setPending(true);
    const { error: err } = await authClient.signUp.email({
      name: String(f.get("name") ?? "").trim(),
      email: String(f.get("email") ?? "").trim(),
      password,
      callbackURL: "/studio",
    });
    setPending(false);
    if (err) return setError(err.message ?? "Could not create account.");
    setDone(String(f.get("email")));
  }

  if (done)
    return (
      <FormMessage kind="success">
        {emailDelivered ? (
          <>Account created. We sent a verification link to {done}. Check your inbox (and spam), verify, then log in.</>
        ) : (
          <>
            Account created. <strong>This environment does not send real email</strong>, so no message was delivered to {done}.
            For local testing, find the verification link in the server log (<code>docker compose logs app</code>) or run{" "}
            <code>npm run dev:verify -- {done}</code>.
          </>
        )}
      </FormMessage>
    );

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <Field id="name" name="name" label="Your name or business name" required autoComplete="name" />
      <Field id="email" name="email" type="email" label="Email" required autoComplete="email" />
      <Field id="password" name="password" type="password" label="Password (min 10 characters)" required autoComplete="new-password" minLength={10} />
      <label className="flex items-start gap-2 text-sm text-muted">
        <input type="checkbox" name="terms" className="mt-1" />
        <span>I have read the draft Terms and Privacy policy.</span>
      </label>
      {error && <FormMessage kind="error">{error}</FormMessage>}
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Creating account…" : "Create account"}
      </Button>
    </form>
  );
}
