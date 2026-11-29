import Link from "next/link";
import { Logo } from "@/components/ui/logo";
import { footerGroups } from "./nav-data";

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4">
        <div>
          <Logo />
          <p className="mt-3 text-sm text-muted">Ideas deserve extraordinary ads.</p>
        </div>
        {footerGroups.map((g) => (
          <div key={g.title}>
            <h2 className="text-sm font-semibold text-navy">{g.title}</h2>
            <ul className="mt-3 space-y-2">
              {g.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-sm text-muted hover:text-navy">{l.label}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-border px-4 py-6 text-center text-xs text-muted sm:px-6">
        © Adnivo. Google and Canva are trademarks of their respective owners; Adnivo is
        not affiliated with or endorsed by them.
      </div>
    </footer>
  );
}
