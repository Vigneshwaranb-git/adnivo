import type { Metadata } from "next";
import { PageHero, Prose, StatusNote } from "@/components/marketing/section";

export const metadata: Metadata = { title: "Refund & cancellation (draft)" };

export default function RefundsPage() {
  return (
    <>
      <PageHero title="Refund & cancellation policy" intro="Draft for engineering reference." />
      <Prose>
        <StatusNote>Billing is not enabled and no terms are in force. This policy will be written and legally reviewed before paid plans launch.</StatusNote>
        <h2>Topics to be covered</h2>
        <ul>
          <li>Cancelling a subscription and end of billing period.</li>
          <li>Refund eligibility and credit release on failed generations.</li>
          <li>Taxes (including GST) and invoices.</li>
        </ul>
      </Prose>
    </>
  );
}
