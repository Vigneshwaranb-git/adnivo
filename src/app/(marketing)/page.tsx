import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { Card, Section, StatusNote } from "@/components/marketing/section";
import { faqs } from "@/components/marketing/faq-data";

const steps = [
  ["Brief", "Describe your product, audience, objective and offer."],
  ["Creative direction", "Review a generated script, storyboard or copy and visual direction."],
  ["Production", "Continue through a supported provider workflow, or import your finished file."],
  ["Review & export", "Approve, organise and download your outputs in one library."],
];

const useCases = [
  ["Entrepreneurs", "Promotional creatives without a large creative team."],
  ["Creators", "Consistent sponsored and promotional content."],
  ["E-commerce brands", "Product, offer and seasonal ad concepts."],
  ["Agencies", "Multiple client projects and brand kits in one place."],
];

export default function HomePage() {
  return (
    <>
      <div className="bg-navy text-white">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
          <p className="text-sm font-semibold uppercase tracking-wider text-brand-soft">Ideas deserve extraordinary ads.</p>
          <h1 className="mt-4 max-w-3xl font-display text-4xl font-bold leading-tight sm:text-6xl">
            Turn your ideas into ads that get noticed.
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-white/80">
            Create professional video and static advertisements for your business with one AI-powered creative studio.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/signup">Start creating</ButtonLink>
            <ButtonLink href="/products" variant="secondary">Explore Adnivo</ButtonLink>
          </div>
        </div>
      </div>

      <Section eyebrow="Products" title="Two creative workflows, one workspace">
        <div className="grid gap-6 md:grid-cols-2">
          <Card title="Adnivo Motion">
            <p>
              Turn your campaign ideas into compelling video ad workflows. Build your script, storyboard and creative
              direction, then continue through supported video production integrations.
            </p>
            <Link href="/motion" className="mt-4 inline-block font-semibold text-brand">Learn about Motion →</Link>
          </Card>
          <Card title="Adnivo Design">
            <p>
              Create campaign-ready static ad concepts, headlines and visual directions, then take them into supported
              design workflows.
            </p>
            <Link href="/design" className="mt-4 inline-block font-semibold text-brand">Learn about Design →</Link>
          </Card>
        </div>
      </Section>

      <Section tone="soft" eyebrow="How it works" title="From brief to finished ad">
        <ol className="grid gap-6 md:grid-cols-4">
          {steps.map(([t, d], i) => (
            <li key={t} className="rounded-2xl border border-border bg-white p-6">
              <span className="font-display text-2xl font-bold text-brand">{i + 1}</span>
              <h3 className="mt-2 font-display font-semibold text-navy">{t}</h3>
              <p className="mt-1 text-sm text-muted">{d}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section eyebrow="Use cases" title="Built for people who need ads, not design headaches">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {useCases.map(([t, d]) => (
            <Card key={t} title={t}>{d}</Card>
          ))}
        </div>
      </Section>

      <Section tone="soft" eyebrow="Pricing" title="Plans are being finalised">
        <div className="space-y-4">
          <StatusNote>
            We have not published prices yet. Plans (Free, Creator, Pro, Studio, Business and All-Access) will be
            announced once validated.
          </StatusNote>
          <ButtonLink href="/pricing" variant="secondary">See planned plans</ButtonLink>
        </div>
      </Section>

      <Section eyebrow="FAQ" title="Questions, answered honestly">
        <div className="max-w-3xl space-y-3">
          {faqs.slice(0, 4).map((f) => (
            <details key={f.q} className="rounded-xl border border-border bg-white p-4">
              <summary className="cursor-pointer font-semibold text-navy">{f.q}</summary>
              <p className="mt-2 text-sm text-muted">{f.a}</p>
            </details>
          ))}
          <Link href="/faq" className="inline-block font-semibold text-brand">All questions →</Link>
        </div>
      </Section>

      <div className="bg-navy text-white">
        <div className="mx-auto max-w-6xl px-4 py-16 text-center sm:px-6">
          <h2 className="font-display text-3xl font-bold">Ready to create your next ad?</h2>
          <div className="mt-6 flex justify-center gap-3">
            <ButtonLink href="/signup">Start creating</ButtonLink>
            <ButtonLink href="/contact" variant="secondary">Talk to us</ButtonLink>
          </div>
        </div>
      </div>
    </>
  );
}
