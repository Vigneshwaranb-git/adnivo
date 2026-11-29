import { describe, expect, it } from "vitest";
import { canManage, canWrite } from "@/modules/workspaces/permissions";
import { createProjectInput, listProjectsInput } from "@/modules/projects/schema";

describe("permissions", () => {
  it("viewers cannot write; editors cannot delete", () => {
    expect(canWrite("viewer")).toBe(false);
    expect(canWrite("editor")).toBe(true);
    expect(canManage("editor")).toBe(false);
    expect(canManage("admin")).toBe(true);
    expect(canManage("owner")).toBe(true);
  });
});

describe("project schemas", () => {
  it("requires name and valid type", () => {
    expect(createProjectInput.safeParse({ name: " ", type: "video" }).success).toBe(false);
    expect(createProjectInput.safeParse({ name: "A", type: "audio" }).success).toBe(false);
    expect(createProjectInput.safeParse({ name: "A", type: "static" }).success).toBe(true);
  });
  it("rejects over-long names", () => {
    expect(createProjectInput.safeParse({ name: "x".repeat(121), type: "video" }).success).toBe(false);
  });
  it("defaults list filters", () => {
    const f = listProjectsInput.parse({});
    expect(f.sort).toBe("updated_desc");
    expect(f.includeArchived).toBe(false);
  });
});
