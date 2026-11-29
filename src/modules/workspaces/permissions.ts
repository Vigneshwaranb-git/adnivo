export type Role = "owner" | "admin" | "editor" | "viewer";

const WRITE_ROLES: readonly Role[] = ["owner", "admin", "editor"];
const MANAGE_ROLES: readonly Role[] = ["owner", "admin"];

export const canWrite = (role: Role) => WRITE_ROLES.includes(role);
/** Destructive actions (delete) are restricted to owners and admins. */
export const canManage = (role: Role) => MANAGE_ROLES.includes(role);

/** Identity + workspace resolved on the server from the session. Never built from client input. */
export type ActorContext = { userId: string; workspaceId: string; role: Role };

export class ForbiddenError extends Error {
  constructor(message = "You do not have permission to do that.") {
    super(message);
    this.name = "ForbiddenError";
  }
}
