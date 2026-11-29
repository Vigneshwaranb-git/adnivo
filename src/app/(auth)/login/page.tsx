import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <>
      <h1 className="font-display text-2xl font-bold text-navy">Log in</h1>
      <div className="mt-6">
        <LoginForm />
      </div>
      <p className="mt-6 text-sm text-muted">
        New to Adnivo? <Link href="/signup" className="font-semibold text-brand">Sign up</Link>
      </p>
    </>
  );
}
