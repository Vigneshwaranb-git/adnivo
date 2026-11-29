export type JobStatus = "queued" | "processing" | "needs_user_action" | "completed" | "failed" | "cancelled";

const TRANSITIONS: Record<JobStatus, readonly JobStatus[]> = {
  queued: ["processing", "needs_user_action", "failed", "cancelled"],
  processing: ["needs_user_action", "completed", "failed", "cancelled"],
  needs_user_action: ["processing", "completed", "failed", "cancelled"],
  completed: [],
  failed: [],
  cancelled: [],
};

export const isTerminal = (s: JobStatus) => TRANSITIONS[s].length === 0;
export const canTransition = (from: JobStatus, to: JobStatus) => TRANSITIONS[from].includes(to);

export class InvalidTransitionError extends Error {
  constructor(from: JobStatus, to: JobStatus) {
    super(`Invalid job transition: ${from} -> ${to}`);
    this.name = "InvalidTransitionError";
  }
}

export function assertTransition(from: JobStatus, to: JobStatus) {
  if (!canTransition(from, to)) throw new InvalidTransitionError(from, to);
}
