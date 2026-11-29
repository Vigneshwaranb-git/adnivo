import type { JobStatus } from "@/modules/generation/state-machine";

export type ProviderCapability = {
  canGenerate: boolean;
  canEdit: boolean;
  canExport: boolean;
  requiresUserHandoff: boolean;
  supportedAspectRatios: string[];
  supportedLanguages?: string[];
};

export type CreativeJobInput = {
  workspaceId: string;
  projectId: string;
  briefId: string;
  idempotencyKey: string;
};

export type CreativeJobResult = {
  providerJobId?: string;
  status: Exclude<JobStatus, "cancelled">;
  safeMessage?: string;
};

export interface VideoProvider {
  readonly key: string;
  getCapabilities(): Promise<ProviderCapability>;
  submit(input: CreativeJobInput): Promise<CreativeJobResult>;
  getStatus?(providerJobId: string): Promise<CreativeJobResult>;
  cancel?(providerJobId: string): Promise<void>;
}
