import type { Metadata } from "next";
import { PageHero, Section } from "@/components/marketing/section";

export const metadata: Metadata = {
  title: "How it works",
  description: "From brief to creative direction to production handoff and export.",
};

const steps = [
  ["1. Brief", "Choose video or static, then describe your product, audience, objective and brand."],
  ["2. Creative direction", "Review proposed copy, script or storyboard. Edit and approve the brief."],
  ["3. Production", "Submit to a supported provider workflow or hand off manually. Jobs are tracked and retryable."],
  ["4. Review & export", "Import or receive the output, review it, and download where permissions allow."],
];

export default function HowItWorksPage() {
  return (
    <>
      <PageHero eyebrow="How it works" title="A guided path from idea to ad" intro="You stay in control: nothing is produced or published without your approval." />
      <Section>
        <ol className="space-y-4">
          {steps.map(([t, d]) => (
            <li key={t} className="rounded-2xl border border-border p-6">
              <h2 className="font-display text-xl font-semibold text-navy">{t}</h2>
              <p className="mt-1 text-muted">{d}</p>
            </li>
          ))}
        </ol>
      </Section>
    </>
  );
}
