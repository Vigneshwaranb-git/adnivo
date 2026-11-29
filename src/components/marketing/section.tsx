import type { ReactNode } from "react";

export function Section({
  title,
  eyebrow,
  intro,
  children,
  tone = "plain",
  id,
}: {
  title?: string;
  eyebrow?: string;
  intro?: string;
  children?: ReactNode;
  tone?: "plain" | "soft";
  id?: string;
}) {
  return (
    <section id={id} className={tone === "soft" ? "bg-surface" : ""}>
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        {eyebrow && <p className="text-sm font-semibold uppercase tracking-wider text-brand">{eyebrow}</p>}
        {title && <h2 className="mt-2 font-display text-3xl font-bold text-navy sm:text-4xl">{title}</h2>}
        {intro && <p className="mt-3 max-w-2xl text-lg text-muted">{intro}</p>}
        {children && <div className="mt-10">{children}</div>}
      </div>
    </section>
  );
}

export function PageHero({ title, intro, eyebrow }: { title: string; intro: string; eyebrow?: string }) {
  return (
    <div className="bg-surface">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        {eyebrow && <p className="text-sm font-semibold uppercase tracking-wider text-brand">{eyebrow}</p>}
        <h1 className="mt-2 max-w-3xl font-display text-4xl font-bold text-navy sm:text-5xl">{title}</h1>
        <p className="mt-4 max-w-2xl text-lg text-muted">{intro}</p>
      </div>
    </div>
  );
}

export function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-white p-6">
      <h3 className="font-display text-lg font-semibold text-navy">{title}</h3>
      <div className="mt-2 text-sm leading-relaxed text-muted">{children}</div>
    </div>
  );
}

export function StatusNote({ children }: { children: ReactNode }) {
  return (
    <p role="note" className="rounded-lg border border-brand/30 bg-brand-soft px-4 py-3 text-sm text-navy">
      {children}
    </p>
  );
}

export function Prose({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 [&_h2]:mt-8 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-navy [&_li]:ml-5 [&_li]:list-disc [&_p]:mt-3 [&_p]:text-muted [&_ul]:mt-3 [&_ul]:text-muted">
      {children}
    </div>
  );
}
