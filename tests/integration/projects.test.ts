import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { inArray } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { provisionUser } from "@/modules/workspaces/service";
import { useStudioPlan } from "../helpers";
import { ForbiddenError, type ActorContext } from "@/modules/workspaces/permissions";
import * as projects from "@/modules/projects/service";

const stamp = Date.now();
const ids = [`pj-a-${stamp}`, `pj-b-${stamp}`];
let A: ActorContext;
let B: ActorContext;

beforeAll(async () => {
  for (const id of ids) await db().insert(schema.user).values({ id, name: id, email: `${id}@example.test` });
  A = { userId: ids[0], workspaceId: await provisionUser({ userId: ids[0], displayName: "A" }), role: "owner" };
  B = { userId: ids[1], workspaceId: await provisionUser({ userId: ids[1], displayName: "B" }), role: "owner" };
  await useStudioPlan(A.workspaceId);
  await useStudioPlan(B.workspaceId);
});

afterAll(async () => {
  // Projects reference their creator without cascade, so remove workspaces (and their projects) first.
  await db().delete(schema.workspaces).where(inArray(schema.workspaces.ownerUserId, ids));
  await db().delete(schema.user).where(inArray(schema.user.id, ids));
});

describe("projects (requires local Postgres)", () => {
  it("supports create, list, rename, archive, restore and delete", async () => {
    const p = await projects.createProject(A, { name: "Diwali Sale", type: "video" });
    expect((await projects.listProjects(A)).map((r) => r.id)).toContain(p.id);

    await projects.updateProject(A, p.id, { name: "Diwali Sale 2" });
    expect((await projects.getProject(A, p.id))?.name).toBe("Diwali Sale 2");

    await projects.setArchived(A, p.id, true);
    expect((await projects.listProjects(A)).map((r) => r.id)).not.toContain(p.id);
    expect((await projects.listProjects(A, { includeArchived: true })).map((r) => r.id)).toContain(p.id);

    await projects.setArchived(A, p.id, false);
    expect((await projects.getProject(A, p.id))?.status).toBe("draft");

    expect(await projects.deleteProject(A, p.id)).toBe(true);
    expect(await projects.getProject(A, p.id)).toBeNull();
  });

  it("search treats % and _ literally and filters by type", async () => {
    await projects.createProject(A, { name: "100% Cotton", type: "static" });
    await projects.createProject(A, { name: "Other", type: "video" });
    expect((await projects.listProjects(A, { q: "100%" })).map((r) => r.name)).toEqual(["100% Cotton"]);
    expect((await projects.listProjects(A, { q: "%" })).length).toBe(1);
    expect((await projects.listProjects(A, { type: "video" })).every((r) => r.type === "video")).toBe(true);
  });

  it("never exposes or mutates another workspace's projects", async () => {
    const p = await projects.createProject(A, { name: "Secret launch", type: "campaign" });

    expect(await projects.getProject(B, p.id)).toBeNull();
    expect((await projects.listProjects(B)).map((r) => r.id)).not.toContain(p.id);
    expect(await projects.updateProject(B, p.id, { name: "hacked" })).toBeNull();
    expect(await projects.setArchived(B, p.id, true)).toBeNull();
    expect(await projects.deleteProject(B, p.id)).toBe(false);

    const still = await projects.getProject(A, p.id);
    expect(still?.name).toBe("Secret launch");
    expect(still?.status).toBe("draft");
  });

  it("enforces roles: viewer cannot write, editor cannot delete", async () => {
    const p = await projects.createProject(A, { name: "Roles", type: "static" });
    const viewer: ActorContext = { ...A, role: "viewer" };
    const editor: ActorContext = { ...A, role: "editor" };
    await expect(projects.createProject(viewer, { name: "x", type: "video" })).rejects.toBeInstanceOf(ForbiddenError);
    await expect(projects.updateProject(viewer, p.id, { name: "x" })).rejects.toBeInstanceOf(ForbiddenError);
    await expect(projects.deleteProject(editor, p.id)).rejects.toBeInstanceOf(ForbiddenError);
    expect(await projects.updateProject(editor, p.id, { name: "Roles v2" })).not.toBeNull();
  });

  it("rejects malformed ids without querying", async () => {
    expect(await projects.getProject(A, "not-a-uuid")).toBeNull();
  });

  it("records audit entries", async () => {
    const p = await projects.createProject(A, { name: "Audited", type: "video" });
    const rows = await db().select().from(schema.auditLogs);
    expect(rows.some((r) => r.resourceId === p.id && r.action === "project.created" && r.workspaceId === A.workspaceId)).toBe(true);
  });
});
