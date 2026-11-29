import type { Metadata } from "next";
import { PageHero, Prose, StatusNote } from "@/components/marketing/section";

export const metadata: Metadata = { title: "Privacy policy (draft)" };

export default function PrivacyPage() {
  return (
    <>
      <PageHero title="Privacy policy" intro="Draft for engineering reference." />
      <Prose>
        <StatusNote>Draft, not legally reviewed. It must be reviewed by a qualified professional before launch and does not claim compliance with any law.</StatusNote>
        <h2>Principles we are building to</h2>
        <ul>
          <li>Collect only data needed to run your workspace.</li>
          <li>Store uploads privately and share them only through expiring links.</li>
          <li>Not send your assets or briefs to third-party providers without clear disclosure.</li>
          <li>Offer account and data deletion requests.</li>
        </ul>
        <h2>Processors</h2>
        <p>A list of data processors will be documented here once providers are selected.</p>
      </Prose>
    </>
  );
}
