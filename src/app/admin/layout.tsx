import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Adnivo Admin" }, robots: { index: false, follow: false } };

// Deliberately no admin chrome here: it would be sent to non-admins. Each page renders <AdminShell>, which calls
// requireAdmin() first, and every admin page and action re-checks on its own.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
      <Suspense fallback={<p className="text-sm text-muted">Loading…</p>}>{children}</Suspense>
    </main>
  );
}
