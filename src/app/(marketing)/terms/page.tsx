import type { Metadata } from "next";
import { PageHero, Prose, StatusNote } from "@/components/marketing/section";

export const metadata: Metadata = { title: "Terms of service (draft)" };

export default function TermsPage() {
  return (
    <>
      <PageHero title="Terms of service" intro="Draft for engineering reference." />
      <Prose>
        <StatusNote>Draft, not legally reviewed. Must be reviewed by a qualified professional before launch.</StatusNote>
        <h2>Acceptable use (intended)</h2>
        <ul>
          <li>No impersonation, deceptive advertising or unlawful content.</li>
          <li>Upload only content you have rights to use.</li>
          <li>Follow the content policies of third-party providers you use.</li>
        </ul>
        <h2>No guarantees</h2>
        <p>Adnivo does not guarantee sales, conversions, virality or advertising performance. You review and approve all ads before use.</p>
      </Prose>
    </>
  );
}
