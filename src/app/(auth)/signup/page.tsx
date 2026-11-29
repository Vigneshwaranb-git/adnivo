import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = { title: "Sign up" };

// Read at request time so the message always reflects the running configuration.
async function Form() {
  await connection();
  return <SignupForm emailDelivered={process.env.EMAIL_PROVIDER === "smtp"} />;
}

export default function SignupPage() {
  return (
    <>
      <h1 className="font-display text-2xl font-bold text-navy">Start creating</h1>
      <div className="mt-6">
        <Suspense fallback={<p className="text-sm text-muted">Loading…</p>}>
          <Form />
        </Suspense>
      </div>
      <p className="mt-6 text-sm text-muted">
        Already have an account? <Link href="/login" className="font-semibold text-brand">Log in</Link>
      </p>
    </>
  );
}
