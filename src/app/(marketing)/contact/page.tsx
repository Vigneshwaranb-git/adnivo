import type { Metadata } from "next";
import { PageHero, Prose, StatusNote } from "@/components/marketing/section";

export const metadata: Metadata = { title: "Contact & support", description: "Contact Adnivo." };

export default function ContactPage() {
  return (
    <>
      <PageHero eyebrow="Contact" title="Contact & support" intro="We are setting up support channels." />
      <Prose>
        <StatusNote>
          A support contact has not been configured yet, and we will not show a placeholder address. The support form
          arrives with accounts (support requests are stored per workspace). Set the real support email before launch.
        </StatusNote>
        <h2>What you can do now</h2>
        <p>Read the FAQ for what is and is not available today.</p>
      </Prose>
    </>
  );
}
