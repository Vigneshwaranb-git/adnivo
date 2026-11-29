import Link from "next/link";
import { Logo } from "@/components/ui/logo";
import { SignOutButton } from "@/components/dashboard/sign-out-button";
import { requireStudioContext } from "@/lib/auth/session";

export default async function StudioLayout({ children }: { children: React.ReactNode }) {
  const { profile, workspace } = await requireStudioContext();
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-border">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/studio" aria-label="Adnivo Studio"><Logo /></Link>
          <nav aria-label="Studio" className="flex items-center gap-1 text-sm">
            <Link href="/studio" className="rounded-lg px-3 py-2 hover:bg-surface">Overview</Link>
            <Link href="/studio/projects" className="rounded-lg px-3 py-2 hover:bg-surface">Projects</Link>
            <Link href="/studio/brands" className="rounded-lg px-3 py-2 hover:bg-surface">Brand kits</Link>
            <Link href="/studio/library" className="rounded-lg px-3 py-2 hover:bg-surface">Library</Link>
            <Link href="/studio/usage" className="rounded-lg px-3 py-2 hover:bg-surface">Usage</Link>
            <Link href="/studio/billing" className="rounded-lg px-3 py-2 hover:bg-surface">Billing</Link>
            <Link href="/studio/support" className="rounded-lg px-3 py-2 hover:bg-surface">Help</Link>
            <Link href="/studio/settings" className="rounded-lg px-3 py-2 hover:bg-surface">Settings</Link>
            <SignOutButton />
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
        <p className="text-xs text-muted">{workspace.name} · {profile.displayName}</p>
        {children}
      </main>
    </div>
  );
}
