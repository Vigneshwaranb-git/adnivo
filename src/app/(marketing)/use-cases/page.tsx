import type { Metadata } from "next";
import { Card, PageHero, Section } from "@/components/marketing/section";

export const metadata: Metadata = {
  title: "Use cases",
  description: "Adnivo for entrepreneurs, creators, e-commerce brands, agencies and businesses.",
};

const cases = [
  ["Entrepreneurs & founders", "Launch promotions without hiring a full creative team."],
  ["Creators & influencers", "Plan promotional content with consistent messaging."],
  ["Small & medium businesses", "Product, service and offer ads from one organised workspace."],
  ["E-commerce & D2C", "Concepts for products, sales and seasonal campaigns."],
  ["Freelancers & agencies", "Separate projects and brand kits per client."],
  ["Larger teams (later)", "Shared brand assets and approvals, planned for a later phase."],
];

export default function UseCasesPage() {
  return (
    <>
      <PageHero eyebrow="Use cases" title="Made for people who need ads" intro="Adnivo is designed for small teams and individuals first." />
      <Section>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {cases.map(([t, d]) => (
            <Card key={t} title={t}>{d}</Card>
          ))}
        </div>
      </Section>
    </>
  );
}
