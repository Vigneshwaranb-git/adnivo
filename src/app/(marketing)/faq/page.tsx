import type { Metadata } from "next";
import { PageHero, Section } from "@/components/marketing/section";
import { faqs } from "@/components/marketing/faq-data";

export const metadata: Metadata = { title: "FAQ", description: "Frequently asked questions about Adnivo." };

export default function FaqPage() {
  return (
    <>
      <PageHero eyebrow="FAQ" title="Frequently asked questions" intro="Straight answers, including what is not available yet." />
      <Section>
        <div className="max-w-3xl space-y-3">
          {faqs.map((f) => (
            <details key={f.q} className="rounded-xl border border-border bg-white p-4">
              <summary className="cursor-pointer font-semibold text-navy">{f.q}</summary>
              <p className="mt-2 text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </Section>
    </>
  );
}
