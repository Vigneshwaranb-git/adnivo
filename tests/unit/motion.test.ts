import { describe, expect, it } from "vitest";
import { assertTransition, canTransition, isTerminal } from "@/modules/generation/state-machine";
import { sniffVideo, safeDisplayName } from "@/lib/storage/sniff";
import { buildStarterOutline, videoBriefInput } from "@/modules/briefs/video-brief";

const valid = {
  productName: "Chai Co",
  description: "Single-estate tea",
  audience: "Urban millennials",
  objective: "sales",
  keyMessage: "Fresh from Assam",
  tone: "premium",
  cta: "Shop now",
  language: "English",
  platform: "instagram",
  aspectRatio: "9:16",
  durationSeconds: "30",
};

describe("job state machine", () => {
  it("allows the documented transitions", () => {
    expect(canTransition("queued", "needs_user_action")).toBe(true);
    expect(canTransition("needs_user_action", "completed")).toBe(true);
    expect(canTransition("processing", "failed")).toBe(true);
  });
  it("rejects invalid ones and treats end states as terminal", () => {
    expect(canTransition("completed", "processing")).toBe(false);
    expect(canTransition("failed", "queued")).toBe(false);
    expect(() => assertTransition("cancelled", "completed")).toThrow();
    expect(isTerminal("completed") && isTerminal("failed") && isTerminal("cancelled")).toBe(true);
    expect(isTerminal("queued")).toBe(false);
  });
});

describe("video sniffing", () => {
  const mp4 = Uint8Array.from([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d]);
  it("detects mp4, mov and webm by magic bytes", () => {
    expect(sniffVideo(mp4)?.ext).toBe("mp4");
    const mov = Uint8Array.from(mp4);
    mov.set([0x71, 0x74, 0x20, 0x20], 8);
    expect(sniffVideo(mov)?.ext).toBe("mov");
    expect(sniffVideo(Uint8Array.from([0x1a, 0x45, 0xdf, 0xa3, 0, 0, 0, 0]))?.ext).toBe("webm");
  });
  it("rejects scripts and executables renamed as video", () => {
    expect(sniffVideo(new TextEncoder().encode("<script>alert(1)</script>"))).toBeNull();
    expect(sniffVideo(Uint8Array.from([0x4d, 0x5a, 0x90, 0, 3, 0, 0, 0, 4, 0, 0, 0]))).toBeNull();
  });
  it("sanitises display names", () => {
    expect(safeDisplayName("../../etc/passwd.exe", "mp4")).toBe("etcpasswd.mp4");
    expect(safeDisplayName("", "mp4")).toBe("video.mp4");
  });
});

describe("video brief", () => {
  it("validates and coerces duration", () => {
    const r = videoBriefInput.safeParse(valid);
    expect(r.success && r.data.durationSeconds).toBe(30);
  });
  it("rejects unsupported duration and missing fields", () => {
    expect(videoBriefInput.safeParse({ ...valid, durationSeconds: "45" }).success).toBe(false);
    expect(videoBriefInput.safeParse({ ...valid, keyMessage: "" }).success).toBe(false);
  });
  it("starter outline is deterministic and sized to duration", () => {
    const b = videoBriefInput.parse(valid);
    const o = buildStarterOutline(b);
    expect(o).toEqual(buildStarterOutline(b));
    expect(o.script).toContain("Chai Co");
    expect(o.storyboard.split("\n")).toHaveLength(4);
  });
});
