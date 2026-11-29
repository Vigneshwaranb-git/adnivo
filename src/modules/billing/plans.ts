import { z } from "zod";

/**
 * Central plan catalogue. Entitlements and limits live HERE and in the database, never in UI code.
 *
 * IMPORTANT: prices and allowances below are INDICATIVE PLACEHOLDERS for sandbox testing. They have not been
 * validated commercially and must be reviewed before any real charge. The public pricing page still says
 * "Price to be announced" for this reason.
 */
export const entitlementConfig = z.object({
  /** Credits granted at the start of each paid period. */
  monthlyCredits: z.number().int().min(0),
  /** One-time credits granted when a workspace is created (free trial). */
  trialCredits: z.number().int().min(0).default(0),
  maxProjects: z.number().int().min(1),
  maxBrandKits: z.number().int().min(0),
  indicative: z.boolean().default(true),
});
export type Entitlements = z.infer<typeof entitlementConfig>;

export type PlanDef = {
  key: string;
  name: string;
  active: boolean;
  billingInterval: "none" | "month" | "year";
  currency: string;
  priceMinorUnits: number;
  entitlements: Entitlements;
  blurb: string;
};

export const FREE_PLAN_KEY = "free";

export const PLAN_DEFS: PlanDef[] = [
  {
    key: FREE_PLAN_KEY, name: "Free", active: true, billingInterval: "none", currency: "INR", priceMinorUnits: 0,
    blurb: "Limited exploration with trial credits.",
    entitlements: { monthlyCredits: 0, trialCredits: 20, maxProjects: 3, maxBrandKits: 1, indicative: true },
  },
  {
    key: "creator", name: "Creator", active: true, billingInterval: "month", currency: "INR", priceMinorUnits: 49900,
    blurb: "Individual use.",
    entitlements: { monthlyCredits: 200, trialCredits: 0, maxProjects: 25, maxBrandKits: 2, indicative: true },
  },
  {
    key: "pro", name: "Pro", active: true, billingInterval: "month", currency: "INR", priceMinorUnits: 149900,
    blurb: "Higher individual usage and brand assets.",
    entitlements: { monthlyCredits: 800, trialCredits: 0, maxProjects: 100, maxBrandKits: 5, indicative: true },
  },
  {
    key: "studio", name: "Studio", active: true, billingInterval: "month", currency: "INR", priceMinorUnits: 399900,
    blurb: "Agency and multi-project use.",
    entitlements: { monthlyCredits: 3000, trialCredits: 0, maxProjects: 500, maxBrandKits: 20, indicative: true },
  },
  {
    key: "all_access", name: "All-Access", active: true, billingInterval: "month", currency: "INR", priceMinorUnits: 249900,
    blurb: "Eligible video and static features under one plan.",
    entitlements: { monthlyCredits: 1500, trialCredits: 0, maxProjects: 250, maxBrandKits: 10, indicative: true },
  },
  {
    key: "business", name: "Business", active: false, billingInterval: "month", currency: "INR", priceMinorUnits: 0,
    blurb: "Negotiated limits and team capabilities. Contact us.",
    entitlements: { monthlyCredits: 0, trialCredits: 0, maxProjects: 1000, maxBrandKits: 50, indicative: true },
  },
];

export const formatMoney = (minor: number, currency: string) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 }).format(minor / 100);
