import type { VideoProvider } from "./types";

/**
 * The only production video "provider": it generates nothing. It records that the user must produce the
 * video elsewhere and import it. No Google Vids API integration exists or is simulated here
 * (see docs/PROVIDER_INTEGRATIONS.md).
 */
export const manualHandoffVideoProvider: VideoProvider = {
  key: "manual_handoff",
  async getCapabilities() {
    return {
      canGenerate: false,
      canEdit: false,
      canExport: false,
      requiresUserHandoff: true,
      supportedAspectRatios: ["9:16", "16:9", "1:1", "4:5"],
    };
  },
  async submit() {
    return {
      status: "needs_user_action",
      safeMessage: "Produce the video using your preferred tool, then import the finished file here.",
    };
  },
  async cancel() {},
};

export function getVideoProvider(key: string): VideoProvider {
  if (key === manualHandoffVideoProvider.key) return manualHandoffVideoProvider;
  throw new Error(`Unknown video provider: ${key}`);
}
