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

interface CreativeProvider {
  readonly key: string;
  getCapabilities(): Promise<ProviderCapability>;
  submit(input: CreativeJobInput): Promise<CreativeJobResult>;
  getStatus?(providerJobId: string): Promise<CreativeJobResult>;
}

export interface VideoProvider extends CreativeProvider {
  cancel?(providerJobId: string): Promise<void>;
}

export interface StaticDesignProvider extends CreativeProvider {
  export?(providerReference: string): Promise<CreativeJobResult>;
}

export type AnyCreativeProvider = VideoProvider | StaticDesignProvider;
