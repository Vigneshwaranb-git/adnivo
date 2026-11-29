import type { Metadata } from "next";
import { PageHero, Prose } from "@/components/marketing/section";

export const metadata: Metadata = { title: "About", description: "About Adnivo." };

export default function AboutPage() {
  return (
    <>
      <PageHero eyebrow="About" title="Ideas deserve extraordinary ads" intro="Adnivo helps entrepreneurs, creators and small teams produce professional advertising creatives." />
      <Prose>
        <h2>Our approach</h2>
        <p>One workspace for video and static ads: brief, direction, production handoff, review and export.</p>
        <h2>Launch</h2>
        <p>We are launching in India first, with INR pricing planned, and designing for international expansion.</p>
        <h2>Third-party providers</h2>
        <p>Google and Canva are independent companies. Adnivo does not claim partnership, endorsement or guaranteed access to their APIs.</p>
      </Prose>
    </>
  );
}
