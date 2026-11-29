import { z } from "zod";

export const PROJECT_TYPES = ["video", "static", "campaign"] as const;
export const PROJECT_STATUSES = ["draft", "queued", "processing", "review", "completed", "failed", "archived"] as const;
export const SORTS = ["updated_desc", "created_desc", "name_asc"] as const;

export const createProjectInput = z.object({
  name: z.string().trim().min(1, "Enter a project name").max(120),
  description: z.string().trim().max(1000).optional().transform((v) => v || undefined),
  type: z.enum(PROJECT_TYPES, { error: "Choose a project type" }),
});

export const renameProjectInput = z.object({
  name: z.string().trim().min(1, "Enter a project name").max(120),
  description: z.string().trim().max(1000).optional().transform((v) => v || undefined),
});

export const listProjectsInput = z.object({
  q: z.string().trim().max(100).optional(),
  type: z.enum(PROJECT_TYPES).optional(),
  status: z.enum(PROJECT_STATUSES).optional(),
  includeArchived: z.boolean().default(false),
  sort: z.enum(SORTS).default("updated_desc"),
});

export const projectId = z.uuid();

export type CreateProjectInput = z.input<typeof createProjectInput>;
export type ListProjectsInput = z.infer<typeof listProjectsInput>;
