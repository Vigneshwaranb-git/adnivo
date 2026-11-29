import { describe, expect, it } from "vitest";
import { brandKitInput } from "@/modules/brands/schema";
import { briefDefaultsFromKit } from "@/modules/brands/service";
import { libraryFilters } from "@/modules/library/service";
import { canDeleteOutput } from "@/modules/library/service";

describe("brandKitInput", () => {
  it("requires a name and accepts optional fields", () => {
    expect(brandKitInput.safeParse({ name: " " }).success).toBe(false);
    expect(brandKitInput.safeParse({ name: "Chai Co" }).success).toBe(true);
  });
  it("validates hex colours and treats blank as unset", () => {
    expect(brandKitInput.safeParse({ name: "A", primaryColour: "blue" }).success).toBe(false);
    expect(brandKitInput.safeParse({ name: "A", primaryColour: "#12345" }).success).toBe(false);
    const r = brandKitInput.safeParse({ name: "A", primaryColour: "#5B46F0", secondaryColour: "" });
    expect(r.success && r.data.primaryColour).toBe("#5B46F0");
    expect(r.success && r.data.secondaryColour).toBeUndefined();
  });
  it("caps field lengths", () => {
    expect(brandKitInput.safeParse({ name: "x".repeat(81) }).success).toBe(false);
    expect(brandKitInput.safeParse({ name: "A", defaultCta: "x".repeat(61) }).success).toBe(false);
  });
});

describe("briefDefaultsFromKit", () => {
  const kit = {
    colourPalette: { primary: "#5B46F0", secondary: "#111426" },
    typography: { headingFont: "Space Grotesk", bodyFont: "Inter" },
    brandVoice: "Warm and direct",
    defaultCta: "Shop now",
  } as never;
  it("maps kit fields to the right brief kind", () => {
    expect(briefDefaultsFromKit(kit, "static")).toEqual({
      cta: "Shop now",
      primaryColour: "#5B46F0",
      secondaryColour: "#111426",
      typography: "Space Grotesk / Inter",
    });
    expect(briefDefaultsFromKit(kit, "video")).toEqual({ cta: "Shop now", brandVoice: "Warm and direct" });
  });
  it("returns nothing without a kit", () => {
    expect(briefDefaultsFromKit(null, "video")).toEqual({});
  });
});

describe("library filters and permissions", () => {
  it("defaults and rejects bad values", () => {
    const f = libraryFilters.parse({});
    expect(f.range).toBe("all");
    expect(f.sort).toBe("newest");
    expect(libraryFilters.safeParse({ type: "audio" }).success).toBe(false);
    expect(libraryFilters.safeParse({ projectId: "nope" }).success).toBe(false);
  });
  it("viewers never delete; editors only their own; admins and owners any", () => {
    const base = { userId: "me", workspaceId: "w" };
    expect(canDeleteOutput({ ...base, role: "viewer" }, "me")).toBe(false);
    expect(canDeleteOutput({ ...base, role: "editor" }, "me")).toBe(true);
    expect(canDeleteOutput({ ...base, role: "editor" }, "someone-else")).toBe(false);
    expect(canDeleteOutput({ ...base, role: "admin" }, "someone-else")).toBe(true);
    expect(canDeleteOutput({ ...base, role: "owner" }, "someone-else")).toBe(true);
  });
});
