import type { Metadata } from "next";
import { ForgotForm } from "./forgot-form";

export const metadata: Metadata = { title: "Reset password" };

export default function ForgotPasswordPage() {
  return (
    <>
      <h1 className="font-display text-2xl font-bold text-navy">Reset your password</h1>
      <div className="mt-6">
        <ForgotForm />
      </div>
    </>
  );
}
