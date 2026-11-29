import type { Metadata } from "next";
import Link from "next/link";
import { Card, PageHero, Section } from "@/components/marketing/section";

export const metadata: Metadata = {
  title: "Products",
  description: "Adnivo Studio, Motion, Design, Brand and All-Access.",
};

const products = [
  ["Adnivo Studio", "The main workspace for briefs, projects, brand assets and finished ads.", "/how-it-works", "Planned"],
  ["Adnivo Motion", "Video ad briefs, scripts and storyboards with provider handoff.", "/motion", "In development"],
  ["Adnivo Design", "Static ad copy, concepts and visual direction with handoff.", "/design", "In development"],
  ["Adnivo Brand", "Brand kits: logo, colours, fonts and voice, reused across projects.", "/design", "Planned"],
  ["Adnivo All-Access", "One subscription for eligible video and static features.", "/pricing", "Planned"],
  ["Adnivo Teams", "Collaboration and approvals for agencies and teams.", "/pricing", "Later phase"],
  ["Adnivo Insights", "Creative usage and performance insights.", "/pricing", "Later phase"],
];

export default function ProductsPage() {
  return (
    <>
      <PageHero eyebrow="Products" title="One master brand, modular creative products" intro="Everything lives inside Adnivo Studio. Status labels show what exists today." />
      <Section>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {products.map(([name, desc, href, status]) => (
            <Card key={name} title={name}>
              <p>{desc}</p>
              <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-brand">{status}</p>
              <Link href={href} className="mt-2 inline-block font-semibold text-brand">Learn more →</Link>
            </Card>
          ))}
        </div>
      </Section>
    </>
  );
}
