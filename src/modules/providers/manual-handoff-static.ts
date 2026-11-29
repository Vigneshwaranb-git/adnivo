import type { StaticDesignProvider } from "./types";

/**
 * The only static-design "provider": it generates nothing. No Canva API integration exists or is simulated
 * (see docs/PROVIDER_INTEGRATIONS.md). The user designs elsewhere and imports the finished image.
 */
export const manualHandoffStaticProvider: StaticDesignProvider = {
  key: "manual_handoff",
  async getCapabilities() {
    return {
      canGenerate: false,
      canEdit: false,
      canExport: false,
      requiresUserHandoff: true,
      supportedAspectRatios: ["1:1", "4:5", "9:16", "16:9"],
    };
  },
  async submit() {
    return {
      status: "needs_user_action",
      safeMessage: "Create the design in your preferred tool, then import the finished image here.",
    };
  },
};

export function getStaticProvider(key: string): StaticDesignProvider {
  if (key === manualHandoffStaticProvider.key) return manualHandoffStaticProvider;
  throw new Error(`Unknown static provider: ${key}`);
}
