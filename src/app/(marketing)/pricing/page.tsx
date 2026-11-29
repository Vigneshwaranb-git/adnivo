import type { Metadata } from "next";
import { Card, PageHero, Section, StatusNote } from "@/components/marketing/section";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Planned Adnivo plans. Prices are not yet published.",
};

const plans = [
  ["Free", "Limited exploration and trial credits."],
  ["Creator", "Individual use."],
  ["Pro", "Higher individual usage and brand assets."],
  ["Studio", "Agency and multi-project use."],
  ["Business", "Custom limits and team capabilities."],
  ["All-Access", "Eligible video and static features under one plan."],
];

export default function PricingPage() {
  return (
    <>
      <PageHero eyebrow="Pricing" title="Plans are being finalised" intro="We would rather show no price than a wrong one." />
      <Section>
        <div className="mb-8">
          <StatusNote>
            Prices, credit allowances and limits are not published. The plan names below are planned concepts and may
            change. Billing is not yet enabled.
          </StatusNote>
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {plans.map(([n, d]) => (
            <Card key={n} title={n}>
              <p>{d}</p>
              <p className="mt-3 font-semibold text-navy">Price to be announced</p>
            </Card>
          ))}
        </div>
      </Section>
    </>
  );
}
