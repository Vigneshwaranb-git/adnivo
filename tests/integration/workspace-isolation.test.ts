import { afterAll, describe, expect, it } from "vitest";
import { inArray } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { getDefaultWorkspace, getMembership, provisionUser } from "@/modules/workspaces/service";

const ids = [`it-a-${Date.now()}`, `it-b-${Date.now()}`];

afterAll(async () => {
  await db().delete(schema.user).where(inArray(schema.user.id, ids)); // cascades to profiles/workspaces/members
});

describe("workspace isolation (requires local Postgres)", () => {
  it("users only get membership of their own workspace", async () => {
    for (const [i, id] of ids.entries()) {
      await db().insert(schema.user).values({ id, name: `U${i}`, email: `${id}@example.test` });
    }
    const wsA = await provisionUser({ userId: ids[0], displayName: "A" });
    const wsB = await provisionUser({ userId: ids[1], displayName: "B" });

    expect(await getMembership(ids[0], wsA)).not.toBeNull();
    expect(await getMembership(ids[1], wsB)).not.toBeNull();
    expect(await getMembership(ids[0], wsB)).toBeNull();
    expect(await getMembership(ids[1], wsA)).toBeNull();
    expect((await getDefaultWorkspace(ids[0]))?.id).toBe(wsA);
  });
});
