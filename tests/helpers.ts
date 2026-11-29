import { applyPlan } from "@/modules/billing/subscriptions";

/** Test helper: put a workspace on a roomy plan so project limits don't interfere with unrelated tests. */
export async function useStudioPlan(workspaceId: string) {
  const now = new Date();
  await applyPlan(workspaceId, "studio", {
    provider: "test",
    periodStart: now,
    periodEnd: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000),
  });
}
