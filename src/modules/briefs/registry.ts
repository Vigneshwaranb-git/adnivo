import type { ZodType } from "zod";
import { buildStarterOutline, videoBriefInput, type VideoBrief } from "./video-brief";
import { buildStarterCopy, staticBriefInput, type StaticBrief } from "./static-brief";

export type CreativeKind = "video" | "static";

type Def = {
  schema: ZodType<Record<string, unknown>, unknown>;
  /** Fill empty editable fields from the starter template. */
  fill(brief: Record<string, unknown>): Record<string, unknown>;
  /** Returns a message when the brief is not ready to approve. */
  approvalProblem(brief: Record<string, unknown>): string | null;
  projectTypes: readonly string[];
  label: string;
};

export const BRIEF_KINDS: Record<CreativeKind, Def> = {
  video: {
    label: "Video",
    projectTypes: ["video", "campaign"],
    schema: videoBriefInput as unknown as Def["schema"],
    fill(raw) {
      const b = raw as unknown as VideoBrief;
      const o = buildStarterOutline(b);
      return { ...b, script: b.script ?? o.script, storyboard: b.storyboard ?? o.storyboard };
    },
    approvalProblem(raw) {
      const b = raw as unknown as VideoBrief;
      return b.script && b.storyboard ? null : "Add a script and storyboard before approving.";
    },
  },
  static: {
    label: "Static",
    projectTypes: ["static", "campaign"],
    schema: staticBriefInput as unknown as Def["schema"],
    fill(raw) {
      const b = raw as unknown as StaticBrief;
      const c = buildStarterCopy(b);
      return { ...b, supportingCopy: b.supportingCopy ?? c.supportingCopy };
    },
    approvalProblem(raw) {
      const b = raw as unknown as StaticBrief;
      return b.headline && b.cta ? null : "Add a headline and call to action before approving.";
    },
  },
};
