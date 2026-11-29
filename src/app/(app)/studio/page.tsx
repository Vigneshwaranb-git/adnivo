import type { Metadata } from "next";
import { requireStudioContext } from "@/lib/auth/session";
import { StatusNote } from "@/components/marketing/section";

export const metadata: Metadata = { title: "Overview" };

export default async function StudioOverview() {
  const { profile } = await requireStudioContext();
  return (
    <>
      <h1 className="mt-2 font-display text-3xl font-bold text-navy">Welcome, {profile.displayName}</h1>
      <div className="mt-6">
        <StatusNote>
          Your workspace is ready. Projects, Adnivo Motion and Adnivo Design are the next build phases; they will
          appear here when implemented.
        </StatusNote>
      </div>
    </>
  );
}
