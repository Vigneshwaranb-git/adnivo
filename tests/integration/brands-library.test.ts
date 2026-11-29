import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq, inArray } from "drizzle-orm";
import { existsSync } from "node:fs";
import path from "node:path";
import { db, schema } from "@/lib/db";
import { deleteObject } from "@/lib/storage/local";
import { provisionUser } from "@/modules/workspaces/service";
import { ForbiddenError, type ActorContext } from "@/modules/workspaces/permissions";
import { LimitError } from "@/modules/billing/subscriptions";
import * as brands from "@/modules/brands/service";
import * as assets from "@/modules/assets/service";
import * as projects from "@/modules/projects/service";
import * as briefs from "@/modules/briefs/service";
import * as gen from "@/modules/generation/service";
import * as library from "@/modules/library/service";
import { useStudioPlan } from "../helpers";

const stamp = Date.now();
const ids = [`bk-a-${stamp}`, `bk-b-${stamp}`, `bk-c-${stamp}`];
let A: ActorContext; // roomy plan
let B: ActorContext; // second workspace (isolation)
let C: ActorContext; // Free plan (limits)
const stored: string[] = [];

const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64)]);
const mp4 = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypisom"), Buffer.alloc(64)]);
const onDisk = (key: string) => existsSync(path.resolve(process.cwd(), ".storage", key));

const staticInput = {
  productName: "Chai Co", description: "Tea", audience: "All", objective: "sales", keyMessage: "Fresh",
  headline: "Fresh", cta: "Buy", tone: "premium", layout: "image_led", copyStyle: "benefit_led",
  platform: "instagram", format: "instagram_square", language: "English",
};

async function makeWs(id: string): Promise<ActorContext> {
  await db().insert(schema.user).values({ id, name: id, email: `${id}@example.test` });
  return { userId: id, workspaceId: await provisionUser({ userId: id, displayName: id }), role: "owner" };
}

async function output(actor: ActorContext, name: string, type: "static" | "video" = "static") {
  const project = await projects.createProject(actor, { name: `Proj ${name}`, type });
  const kind = type === "static" ? "static" : "video";
  if (kind === "static") await briefs.saveBrief(actor, project.id, "static", staticInput, { fillStarter: true });
  else
    await briefs.saveBrief(actor, project.id, "video", {
      productName: "P", description: "d", audience: "a", objective: "sales", keyMessage: "k", tone: "premium",
      cta: "c", language: "English", platform: "instagram", aspectRatio: "9:16", durationSeconds: 30,
    }, { fillStarter: true });
  const [latest] = await briefs.listBriefs(actor, project.id, kind);
  const brief = await briefs.approveBrief(actor, latest.id);
  const job = await gen.submitJob(actor, brief.id, `bk-key-${stamp}-${name.replace(/\W/g, "")}`);
  const out = await gen.importOutput(actor, job.id, { name: `${name}.${type === "static" ? "png" : "mp4"}`, data: type === "static" ? png : mp4 });
  stored.push(out.storageKey);
  return { project, out };
}

beforeAll(async () => {
  [A, B, C] = [await makeWs(ids[0]), await makeWs(ids[1]), await makeWs(ids[2])];
  await useStudioPlan(A.workspaceId);
  await useStudioPlan(B.workspaceId);
});

afterAll(async () => {
  for (const k of stored) await deleteObject(k);
  const leftovers = await db().select({ k: schema.assets.storageKey }).from(schema.assets).where(inArray(schema.assets.workspaceId, [A.workspaceId, B.workspaceId, C.workspaceId]));
  for (const l of leftovers) await deleteObject(l.k);
  await db().delete(schema.workspaces).where(inArray(schema.workspaces.ownerUserId, ids));
  await db().delete(schema.user).where(inArray(schema.user.id, ids));
});

describe("brand kits (requires local Postgres)", () => {
  it("creates kits; the first becomes default; default is unique and switchable", async () => {
    const one = await brands.createBrandKit(A, { name: "Main", primaryColour: "#5B46F0", defaultCta: "Shop now" });
    const two = await brands.createBrandKit(A, { name: "Second" });
    expect(one.isDefault).toBe(true);
    expect(two.isDefault).toBe(false);
    await brands.setDefaultBrandKit(A, two.id);
    const all = await brands.listBrandKits(A);
    expect(all.filter((k) => k.isDefault).map((k) => k.id)).toEqual([two.id]);
  });

  it("the database refuses a second default for the same workspace", async () => {
    const [kit] = await brands.listBrandKits(A);
    const other = (await brands.listBrandKits(A)).find((k) => !k.isDefault)!;
    await expect(db().update(schema.brandKits).set({ isDefault: true }).where(eq(schema.brandKits.id, other.id === kit.id ? kit.id : other.id))).rejects.toThrow();
  });

  it("deleting the default promotes another kit", async () => {
    const before = await brands.listBrandKits(A);
    const def = before.find((k) => k.isDefault)!;
    expect(await brands.deleteBrandKit(A, def.id)).toBe(true);
    const after = await brands.listBrandKits(A);
    expect(after.filter((k) => k.isDefault)).toHaveLength(1);
    expect(after.map((k) => k.id)).not.toContain(def.id);
  });

  it("validates input and updates", async () => {
    await expect(brands.createBrandKit(A, { name: "" })).rejects.toThrow();
    await expect(brands.createBrandKit(A, { name: "Bad", primaryColour: "red" })).rejects.toThrow();
    const kit = await brands.createBrandKit(A, { name: "Editable" });
    const updated = await brands.updateBrandKit(A, kit.id, { name: "Renamed", secondaryColour: "#111426", headingFont: "Space Grotesk" });
    expect(updated?.name).toBe("Renamed");
    expect(updated?.colourPalette.secondary).toBe("#111426");
    expect(updated?.typography.headingFont).toBe("Space Grotesk");
  });

  it("enforces the plan's brand kit limit", async () => {
    await brands.createBrandKit(C, { name: "Only one" }); // Free plan allows 1
    await expect(brands.createBrandKit(C, { name: "Too many" })).rejects.toBeInstanceOf(LimitError);
  });

  it("accepts only real images as logos, replaces the old file, and cleans up on delete", async () => {
    const kit = await brands.createBrandKit(A, { name: "Logo kit" });
    await expect(brands.setBrandLogo(A, kit.id, { name: "x.png", data: Buffer.from("<svg onload=alert(1)>") })).rejects.toThrow(/unsupported/i);
    await expect(brands.setBrandLogo(A, kit.id, { name: "x.png", data: mp4 })).rejects.toThrow(/unsupported/i);
    await expect(brands.setBrandLogo(A, kit.id, { name: "x.png", data: Buffer.alloc(5 * 1024 * 1024 + 1, 1) })).rejects.toThrow(/5 MB/);

    const first = await brands.setBrandLogo(A, kit.id, { name: "logo one.png", data: png });
    expect(onDisk(first.storageKey)).toBe(true);
    expect(first.storageKey).not.toContain("logo");
    expect(first.scanStatus).toBe("not_scanned");

    const second = await brands.setBrandLogo(A, kit.id, { name: "logo two.png", data: png });
    expect(onDisk(first.storageKey)).toBe(false); // old file removed
    expect(await assets.getAsset(A, first.id)).toBeNull();
    expect((await brands.getBrandKit(A, kit.id))?.logoAssetId).toBe(second.id);

    expect(await brands.deleteBrandKit(A, kit.id)).toBe(true);
    expect(onDisk(second.storageKey)).toBe(false);
  });

  it("isolates kits and logos between workspaces", async () => {
    const kit = await brands.createBrandKit(A, { name: "Private" });
    const asset = await brands.setBrandLogo(A, kit.id, { name: "p.png", data: png });
    expect(await brands.getBrandKit(B, kit.id)).toBeNull();
    expect(await brands.listBrandKits(B)).toHaveLength(0);
    expect(await brands.updateBrandKit(B, kit.id, { name: "hacked" })).toBeNull();
    expect(await brands.setDefaultBrandKit(B, kit.id)).toBeNull();
    expect(await brands.deleteBrandKit(B, kit.id)).toBe(false);
    await expect(brands.setBrandLogo(B, kit.id, { name: "x.png", data: png })).rejects.toThrow(/not found/i);
    expect(await assets.getAsset(B, asset.id)).toBeNull();
    expect((await brands.getBrandKit(A, kit.id))?.name).toBe("Private");
  });

  it("enforces roles and prefills briefs from the default kit", async () => {
    const viewer: ActorContext = { ...A, role: "viewer" };
    const editor: ActorContext = { ...A, role: "editor" };
    await expect(brands.createBrandKit(viewer, { name: "no" })).rejects.toBeInstanceOf(ForbiddenError);
    const kit = (await brands.listBrandKits(A))[0];
    await expect(brands.deleteBrandKit(editor, kit.id)).rejects.toBeInstanceOf(ForbiddenError);

    await brands.updateBrandKit(A, kit.id, { name: kit.name, primaryColour: "#AA00FF", defaultCta: "Book now" });
    await brands.setDefaultBrandKit(A, kit.id);
    const def = await brands.getDefaultBrandKit(A);
    expect(brands.briefDefaultsFromKit(def, "static")).toMatchObject({ primaryColour: "#AA00FF", cta: "Book now" });
  });
});

describe("creative library (requires local Postgres)", () => {
  it("lists outputs with filters, literal search and sorting", async () => {
    const a = await output(A, "alpha");
    const b = await output(A, "100% cotton");
    const v = await output(A, "clip", "video");

    const all = await library.listLibrary(A);
    expect(all.map((i) => i.id)).toEqual(expect.arrayContaining([a.out.id, b.out.id, v.out.id]));
    expect((await library.listLibrary(A, { type: "video" })).every((i) => i.outputType === "video")).toBe(true);
    expect((await library.listLibrary(A, { projectId: a.project.id })).map((i) => i.id)).toEqual([a.out.id]);
    expect((await library.listLibrary(A, { q: "100%" })).map((i) => i.id)).toEqual([b.out.id]);
    expect((await library.listLibrary(A, { q: "proj alpha" })).map((i) => i.id)).toEqual([a.out.id]); // matches project name
    expect((await library.listLibrary(A, { q: "%" })).length).toBe(1); // wildcard treated literally
    const byName = (await library.listLibrary(A, { sort: "name" })).map((i) => i.originalFilename);
    expect(byName).toEqual([...byName].sort((x, y) => x.localeCompare(y)));
    expect((await library.listLibrary(A, { range: "7d" })).length).toBeGreaterThanOrEqual(3);
  });

  it("shows details including the provider workflow", async () => {
    const a = await output(A, "detail");
    const item = await library.getLibraryItem(A, a.out.id);
    expect(item?.projectName).toBe("Proj detail");
    expect(item?.sourceType).toBe("user_uploaded");
    expect(item?.providerKey).toBe("manual_handoff");
    expect(await library.getLibraryItem(A, "not-a-uuid")).toBeNull();
  });

  it("never exposes another workspace's outputs", async () => {
    const a = await output(A, "secret");
    expect(await library.getLibraryItem(B, a.out.id)).toBeNull();
    expect((await library.listLibrary(B)).map((i) => i.id)).not.toContain(a.out.id);
    expect(await library.listLibrary(B, { projectId: a.project.id })).toHaveLength(0);
    expect(await library.deleteOutput(B, a.out.id)).toBe(false);
    expect(onDisk(a.out.storageKey)).toBe(true);
  });

  it("deletes with permission checks and removes the stored file", async () => {
    const a = await output(A, "todelete");
    const viewer: ActorContext = { ...A, role: "viewer" };
    const otherEditor: ActorContext = { ...A, userId: "someone-else", role: "editor" };
    await expect(library.deleteOutput(viewer, a.out.id)).rejects.toBeInstanceOf(ForbiddenError);
    await expect(library.deleteOutput(otherEditor, a.out.id)).rejects.toBeInstanceOf(ForbiddenError);
    expect(onDisk(a.out.storageKey)).toBe(true);

    expect(await library.deleteOutput(A, a.out.id)).toBe(true); // owner
    expect(onDisk(a.out.storageKey)).toBe(false);
    expect(await library.getLibraryItem(A, a.out.id)).toBeNull();
    expect(await library.deleteOutput(A, a.out.id)).toBe(false);
    const audits = await db().select().from(schema.auditLogs).where(eq(schema.auditLogs.workspaceId, A.workspaceId));
    expect(audits.some((x) => x.action === "output.deleted" && x.resourceId === a.out.id)).toBe(true);
  });
});
