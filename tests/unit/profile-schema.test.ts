import { describe, expect, it } from "vitest";
import { profileInput } from "@/modules/users/schema";

const base = { displayName: "Acme", primaryUseCase: "agency", preferredCurrency: "INR" };

describe("profileInput", () => {
  it("accepts valid input and normalises empty industry", () => {
    const r = profileInput.safeParse({ ...base, industry: "" });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.industry).toBeUndefined();
  });
  it("rejects unknown use case and currency", () => {
    expect(profileInput.safeParse({ ...base, primaryUseCase: "x" }).success).toBe(false);
    expect(profileInput.safeParse({ ...base, preferredCurrency: "XYZ" }).success).toBe(false);
  });
  it("rejects blank name", () => {
    expect(profileInput.safeParse({ ...base, displayName: "  " }).success).toBe(false);
  });
});
