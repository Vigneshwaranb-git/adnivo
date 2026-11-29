import Link from "next/link";
import { Logo } from "@/components/ui/logo";
import { ButtonLink } from "@/components/ui/button";
import { productLinks } from "./nav-data";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" aria-label="Adnivo home">
          <Logo />
        </Link>
        <nav aria-label="Primary" className="hidden items-center gap-6 lg:flex">
          {productLinks.map((l) => (
            <Link key={l.href} href={l.href} className="text-sm font-medium text-muted hover:text-navy">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-2 lg:flex">
          <ButtonLink href="/login" variant="ghost">Log in</ButtonLink>
          <ButtonLink href="/signup">Start creating</ButtonLink>
        </div>
        {/* Mobile: CSS-only disclosure, works without JS */}
        <details className="relative lg:hidden">
          <summary className="cursor-pointer list-none rounded-lg border border-border px-3 py-2 text-sm font-semibold">
            Menu
          </summary>
          <nav
            aria-label="Mobile"
            className="absolute right-0 mt-2 flex w-64 flex-col gap-1 rounded-xl border border-border bg-white p-3 shadow-lg"
          >
            {productLinks.map((l) => (
              <Link key={l.href} href={l.href} className="rounded-lg px-3 py-2 text-sm hover:bg-surface">
                {l.label}
              </Link>
            ))}
            <Link href="/login" className="rounded-lg px-3 py-2 text-sm hover:bg-surface">Log in</Link>
            <ButtonLink href="/signup" className="mt-1">Start creating</ButtonLink>
          </nav>
        </details>
      </div>
    </header>
  );
}
