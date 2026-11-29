import Link from "next/link";
import { requireAdmin } from "@/lib/auth/session";
import { Logo } from "@/components/ui/logo";

/**
 * Admin chrome. It lives behind requireAdmin() so a non-admin never receives the header or navigation
 * (they just get the not-found page). Every admin page wraps its content in this.
 */
export async function AdminShell({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <>
      <header className="-mx-4 -mt-8 mb-8 border-b border-border bg-navy text-white sm:-mx-6">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <span className="flex items-center gap-3"><span className="text-white"><Logo /></span><span className="rounded bg-white/15 px-2 py-0.5 text-xs font-semibold">ADMIN</span></span>
          <nav aria-label="Admin" className="flex items-center gap-4 text-sm">
            <Link href="/admin" className="hover:underline">Overview</Link>
            <Link href="/admin/workspaces" className="hover:underline">Workspaces</Link>
            <Link href="/admin/support" className="hover:underline">Support</Link>
            <Link href="/studio" className="text-white/70 hover:underline">Back to Studio</Link>
          </nav>
        </div>
      </header>
      {children}
    </>
  );
}
