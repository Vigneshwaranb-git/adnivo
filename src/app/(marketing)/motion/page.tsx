import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/button";
import { Card, PageHero, Section, StatusNote } from "@/components/marketing/section";

export const metadata: Metadata = {
  title: "Adnivo Motion",
  description: "Video ad briefs, scripts and storyboards, with supported production handoff.",
};

export default function MotionPage() {
  return (
    <>
      <PageHero
        eyebrow="Adnivo Motion"
        title="Turn campaign ideas into video ad workflows"
        intro="Build your script, storyboard and creative direction, then continue through supported video production integrations."
      />
      <Section title="What you will be able to do">
        <div className="grid gap-6 md:grid-cols-3">
          <Card title="Structured brief">Product, audience, objective, offer, tone, CTA, language, platform, aspect ratio and duration.</Card>
          <Card title="Script & storyboard">Review and edit a generated script and scene-by-scene storyboard before anything is produced.</Card>
          <Card title="Track and import">Persisted job status, safe retries, and import of your finished video into your library.</Card>
        </div>
        <div className="mt-8 space-y-4">
          <StatusNote>
            Honest status: direct automated video generation through Google Vids is not available. We are verifying
            what Google officially supports. Until then, Motion prepares your brief and you import the finished video;
            imported files are labelled as user-provided.
          </StatusNote>
          <ButtonLink href="/signup">Start creating</ButtonLink>
        </div>
      </Section>
    </>
  );
}
