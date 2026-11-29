import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/button";
import { Card, PageHero, Section, StatusNote } from "@/components/marketing/section";

export const metadata: Metadata = {
  title: "Adnivo Design",
  description: "Static ad concepts, headlines and visual directions, with supported design handoff.",
};

export default function DesignPage() {
  return (
    <>
      <PageHero
        eyebrow="Adnivo Design"
        title="Campaign-ready static ad concepts"
        intro="Create headlines, supporting copy and visual directions, then take them into supported design workflows."
      />
      <Section title="What you will be able to do">
        <div className="grid gap-6 md:grid-cols-3">
          <Card title="Design brief">Goal, audience, headline, copy, CTA, brand colours and fonts, image direction, platform and dimensions.</Card>
          <Card title="Brand kits">Save logo, colours, fonts and voice once and reuse them across projects.</Card>
          <Card title="Import & organise">Attach your final designs to the project and keep them in one creative library.</Card>
        </div>
        <div className="mt-8 space-y-4">
          <StatusNote>
            Honest status: we have not confirmed a public Canva API for AI design generation for external users.
            Until verified, Design saves your brief and copy and you import the finished design. Adnivo is not
            affiliated with Canva.
          </StatusNote>
          <ButtonLink href="/signup">Start creating</ButtonLink>
        </div>
      </Section>
    </>
  );
}
