import type { Metadata } from "next";
import Link from "next/link";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = { title: "Sign up" };

export default function SignupPage() {
  return (
    <>
      <h1 className="font-display text-2xl font-bold text-navy">Start creating</h1>
      <div className="mt-6">
        <SignupForm />
      </div>
      <p className="mt-6 text-sm text-muted">
        Already have an account? <Link href="/login" className="font-semibold text-brand">Log in</Link>
      </p>
    </>
  );
}
