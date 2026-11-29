import { describe, expect, it } from "vitest";
import { redact } from "@/lib/logging";
import { isAdmin, parseAdminEmails } from "@/modules/admin/auth";
import { supportInput } from "@/modules/support/service";
import { adjustmentInput, supportUpdateInput } from "@/modules/admin/service";

describe("log redaction", () => {
  it("redacts secret-like keys at any depth", () => {
    const out = redact({ password: "hunter2", nested: { apiKey: "k", Authorization: "Bearer x", ok: "fine" }, token: "t", signature: "s" }) as Record<string, unknown>;
    expect(out.password).toBe("[redacted]");
    expect(out.token).toBe("[redacted]");
    expect(out.signature).toBe("[redacted]");
    expect(out.nested).toEqual({ apiKey: "[redacted]", Authorization: "[redacted]", ok: "fine" });
  });
  it("masks email addresses inside strings", () => {
    expect(redact("sent to jane.doe@example.com now")).toBe("sent to j***@example.com now");
  });
  it("truncates very long strings and deep objects", () => {
    expect((redact("x".repeat(2000)) as string).length).toBeLessThan(600);
    expect(redact({ a: { b: { c: { d: { e: 1 } } } } })).toEqual({ a: { b: { c: { d: "[truncated]" } } } });
  });
});

describe("admin allowlist", () => {
  it("parses a comma list, trimming and lowercasing", () => {
    expect(parseAdminEmails(" A@x.com, b@y.com ,, ")).toEqual(["a@x.com", "b@y.com"]);
    expect(parseAdminEmails(undefined)).toEqual([]);
  });
  it("requires a verified, allow-listed email", () => {
    const list = "boss@x.com";
    expect(isAdmin({ email: "Boss@X.com", emailVerified: true }, list)).toBe(true);
    expect(isAdmin({ email: "boss@x.com", emailVerified: false }, list)).toBe(false);
    expect(isAdmin({ email: "other@x.com", emailVerified: true }, list)).toBe(false);
    expect(isAdmin(null, list)).toBe(false);
  });
  it("an empty list means nobody is an admin", () => {
    expect(isAdmin({ email: "boss@x.com", emailVerified: true }, "")).toBe(false);
    expect(isAdmin({ email: "boss@x.com", emailVerified: true }, undefined)).toBe(false);
  });
});

describe("input schemas", () => {
  it("support input", () => {
    expect(supportInput.safeParse({ subject: "Hi", category: "general", message: "long enough message" }).success).toBe(false);
    expect(supportInput.safeParse({ subject: "Help me", category: "hack", message: "long enough message" }).success).toBe(false);
    expect(supportInput.safeParse({ subject: "Help me", category: "data_deletion", message: "please delete my data" }).success).toBe(true);
  });
  it("credit adjustment needs a non-zero whole amount, a reason and explicit confirmation", () => {
    const ok = { amount: "25", reason: "goodwill credit", confirm: true };
    expect(adjustmentInput.safeParse(ok).success).toBe(true);
    expect(adjustmentInput.safeParse({ ...ok, amount: "0" }).success).toBe(false);
    expect(adjustmentInput.safeParse({ ...ok, amount: "1.5" }).success).toBe(false);
    expect(adjustmentInput.safeParse({ ...ok, amount: "999999" }).success).toBe(false);
    expect(adjustmentInput.safeParse({ ...ok, reason: "no" }).success).toBe(false);
    expect(adjustmentInput.safeParse({ ...ok, confirm: false }).success).toBe(false);
  });
  it("support update only allows known statuses", () => {
    expect(supportUpdateInput.safeParse({ status: "resolved" }).success).toBe(true);
    expect(supportUpdateInput.safeParse({ status: "deleted" }).success).toBe(false);
  });
});
