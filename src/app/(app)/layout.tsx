import { Suspense } from "react";

// Session reads happen inside children behind this boundary (Cache Components requirement).
export default function AppGroupLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<p className="p-8 text-sm text-muted">Loading…</p>}>{children}</Suspense>
  );
}
