import { describe, expect, it } from "vitest";
import { sniffImage } from "@/lib/storage/sniff";
import { buildStarterCopy, staticBriefInput } from "@/modules/briefs/static-brief";
import { BRIEF_KINDS } from "@/modules/briefs/registry";

const valid = {
  productName: "Chai Co",
  description: "Single-estate tea from Assam. Picked by hand.",
  audience: "Urban millennials",
  objective: "sales",
  keyMessage: "Fresh from Assam",
  headline: "Fresh from Assam",
  cta: "Shop now",
  tone: "premium",
  layout: "image_led",
  copyStyle: "short_punchy",
  platform: "instagram",
  format: "instagram_square",
  language: "English",
};

describe("static brief schema", () => {
  it("accepts a valid brief", () => {
    expect(staticBriefInput.safeParse(valid).success).toBe(true);
  });
  it("requires headline and CTA", () => {
    expect(staticBriefInput.safeParse({ ...valid, headline: "" }).success).toBe(false);
    expect(staticBriefInput.safeParse({ ...valid, cta: " " }).success).toBe(false);
  });
  it("validates hex colours and treats blank as unset", () => {
    expect(staticBriefInput.safeParse({ ...valid, primaryColour: "red" }).success).toBe(false);
    expect(staticBriefInput.safeParse({ ...valid, primaryColour: "#5B46F0" }).success).toBe(true);
    const r = staticBriefInput.safeParse({ ...valid, primaryColour: "" });
    expect(r.success && r.data.primaryColour).toBeUndefined();
  });
  it("rejects unknown formats", () => {
    expect(staticBriefInput.safeParse({ ...valid, format: "billboard" }).success).toBe(false);
  });
});

describe("starter copy and registry", () => {
  it("is deterministic and shortens for punchy style", () => {
    const b = staticBriefInput.parse(valid);
    expect(buildStarterCopy(b)).toEqual(buildStarterCopy(b));
    expect(buildStarterCopy(b).supportingCopy.length).toBeLessThanOrEqual(80);
  });
  it("registry fills supporting copy only when empty and gates approval", () => {
    const b = staticBriefInput.parse(valid);
    const filled = BRIEF_KINDS.static.fill(b) as { supportingCopy?: string };
    expect(filled.supportingCopy).toBeTruthy();
    expect(BRIEF_KINDS.static.approvalProblem(b)).toBeNull();
    expect(BRIEF_KINDS.static.approvalProblem({ ...b, headline: "" })).not.toBeNull();
  });
  it("kinds map to the right project types", () => {
    expect(BRIEF_KINDS.static.projectTypes).toContain("campaign");
    expect(BRIEF_KINDS.static.projectTypes).not.toContain("video");
    expect(BRIEF_KINDS.video.projectTypes).not.toContain("static");
  });
});

describe("image sniffing", () => {
  it("detects png, jpeg and webp", () => {
    expect(sniffImage(Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]))?.ext).toBe("png");
    expect(sniffImage(Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]))?.ext).toBe("jpg");
    const webp = new TextEncoder().encode("RIFF\0\0\0\0WEBP");
    expect(sniffImage(webp)?.ext).toBe("webp");
  });
  it("rejects SVG, HTML and videos", () => {
    expect(sniffImage(new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg'/>"))).toBeNull();
    expect(sniffImage(new TextEncoder().encode("<html><script>"))).toBeNull();
    expect(sniffImage(Uint8Array.from([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d]))).toBeNull();
  });
});
