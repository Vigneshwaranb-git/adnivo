import "server-only";
import { and, desc, eq, sql } from "drizzle-orm";
import { db, schema } from "@/lib/db";

const L = schema.creditLedger;

export class CreditError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CreditError";
  }
}
export class InsufficientCreditsError extends CreditError {
  constructor() {
    super("Not enough credits.");
    this.name = "InsufficientCreditsError";
  }
}

type Tx = Parameters<Parameters<ReturnType<typeof db>["transaction"]>[0]>[0];
export type Ref = { type: string; id: string };

type Entry = {
  type: (typeof schema.ledgerType.enumValues)[number];
  amount: number;
  idempotencyKey: string;
  userId?: string;
  ref?: Ref;
  description?: string;
};

/**
 * The single write path into the ledger. Atomic: locks the account row, enforces idempotency and the
 * non-negative-balance invariant, appends the entry and updates the cached balance in one transaction.
 * Balances are NEVER taken from client input.
 */
async function post(workspaceId: string, e: Entry, inTx?: Tx) {
  const run = async (tx: Tx) => {
    await tx.insert(schema.creditAccounts).values({ workspaceId }).onConflictDoNothing();
    const [acct] = await tx
      .select()
      .from(schema.creditAccounts)
      .where(eq(schema.creditAccounts.workspaceId, workspaceId))
      .for("update");

    const [dup] = await tx
      .select()
      .from(L)
      .where(and(eq(L.workspaceId, workspaceId), eq(L.idempotencyKey, e.idempotencyKey)))
      .limit(1);
    if (dup) return { entry: dup, duplicate: true };

    const after = acct.balanceCache + e.amount;
    if (after < 0) throw new InsufficientCreditsError();

    const [entry] = await tx
      .insert(L)
      .values({
        workspaceId,
        userId: e.userId,
        type: e.type,
        amount: e.amount,
        balanceAfter: after,
        referenceType: e.ref?.type,
        referenceId: e.ref?.id,
        idempotencyKey: e.idempotencyKey,
        description: e.description,
      })
      .returning();
    await tx
      .update(schema.creditAccounts)
      .set({ balanceCache: after, updatedAt: new Date() })
      .where(eq(schema.creditAccounts.workspaceId, workspaceId));
    return { entry, duplicate: false };
  };
  return inTx ? run(inTx) : db().transaction(run);
}

const positiveInt = (n: number) => {
  if (!Number.isInteger(n) || n <= 0) throw new CreditError("Amount must be a positive whole number.");
};

async function refEntries(workspaceId: string, ref: Ref) {
  return db()
    .select()
    .from(L)
    .where(and(eq(L.workspaceId, workspaceId), eq(L.referenceType, ref.type), eq(L.referenceId, ref.id)));
}

export async function getBalance(workspaceId: string) {
  const [a] = await db()
    .select({ b: schema.creditAccounts.balanceCache })
    .from(schema.creditAccounts)
    .where(eq(schema.creditAccounts.workspaceId, workspaceId));
  return a?.b ?? 0;
}

/** Recomputes the balance from the ledger (the source of truth). Used by tests and reconciliation. */
export async function ledgerSum(workspaceId: string) {
  const [r] = await db()
    .select({ s: sql<number>`coalesce(sum(${L.amount}), 0)::int` })
    .from(L)
    .where(eq(L.workspaceId, workspaceId));
  return r?.s ?? 0;
}

export async function listLedger(workspaceId: string, limit = 50) {
  return db().select().from(L).where(eq(L.workspaceId, workspaceId)).orderBy(desc(L.createdAt)).limit(limit);
}

export async function grantCredits(
  workspaceId: string,
  amount: number,
  idempotencyKey: string,
  description: string,
  opts: { ref?: Ref; userId?: string } = {},
  tx?: Tx,
) {
  positiveInt(amount);
  return post(workspaceId, { type: "grant", amount, idempotencyKey, description, ref: opts.ref, userId: opts.userId }, tx);
}

/** Hold credits for a billable operation. Fails (and changes nothing) if the balance is too low. */
export async function reserveCredits(workspaceId: string, amount: number, ref: Ref, userId?: string) {
  positiveInt(amount);
  return post(workspaceId, {
    type: "reserve",
    amount: -amount,
    idempotencyKey: `reserve:${ref.type}:${ref.id}`,
    ref,
    userId,
    description: "Credits reserved",
  });
}

async function openReservation(workspaceId: string, ref: Ref) {
  const rows = await refEntries(workspaceId, ref);
  const reserve = rows.find((r) => r.type === "reserve");
  if (!reserve) throw new CreditError("No reservation exists for this operation.");
  return { reserve, rows, held: -reserve.amount };
}

/** Confirm a successful billable operation: finalises the reservation (credits stay deducted). */
export async function consumeCredits(workspaceId: string, ref: Ref, userId?: string) {
  const { rows } = await openReservation(workspaceId, ref);
  if (rows.some((r) => r.type === "release")) throw new CreditError("The reservation was already released.");
  return post(workspaceId, {
    type: "consume",
    amount: 0,
    idempotencyKey: `consume:${ref.type}:${ref.id}`,
    ref,
    userId,
    description: "Credits consumed",
  });
}

/** Give reserved credits back (cancelled job, provider failure). */
export async function releaseCredits(workspaceId: string, ref: Ref, userId?: string) {
  const { rows, held } = await openReservation(workspaceId, ref);
  if (rows.some((r) => r.type === "consume")) throw new CreditError("The reservation was already consumed.");
  return post(workspaceId, {
    type: "release",
    amount: held,
    idempotencyKey: `release:${ref.type}:${ref.id}`,
    ref,
    userId,
    description: "Reserved credits released",
  });
}

/** Refund an already-consumed operation (eligible failure after the fact). */
export async function refundCredits(workspaceId: string, ref: Ref, userId?: string) {
  const { rows, held } = await openReservation(workspaceId, ref);
  if (!rows.some((r) => r.type === "consume")) throw new CreditError("Only consumed credits can be refunded.");
  return post(workspaceId, {
    type: "refund",
    amount: held,
    idempotencyKey: `refund:${ref.type}:${ref.id}`,
    ref,
    userId,
    description: "Credits refunded",
  });
}

/** Manual admin adjustment. Always audited. (Admin UI arrives in a later phase.) */
export async function adjustCredits(
  workspaceId: string,
  actorUserId: string,
  amount: number,
  reason: string,
  idempotencyKey: string,
) {
  if (!Number.isInteger(amount) || amount === 0) throw new CreditError("Adjustment must be a non-zero whole number.");
  if (!reason.trim()) throw new CreditError("A reason is required.");
  const res = await post(workspaceId, {
    type: "adjustment",
    amount,
    idempotencyKey: `adjust:${idempotencyKey}`,
    userId: actorUserId,
    description: reason.trim().slice(0, 200),
  });
  if (!res.duplicate) {
    await db().insert(schema.auditLogs).values({
      workspaceId,
      actorUserId,
      action: "credits.adjusted",
      resourceType: "credit_ledger",
      resourceId: res.entry.id,
      metadata: { amount },
    });
  }
  return res;
}

export async function expireCredits(workspaceId: string, amount: number, idempotencyKey: string, description: string) {
  positiveInt(amount);
  return post(workspaceId, { type: "expiry", amount: -amount, idempotencyKey: `expiry:${idempotencyKey}`, description });
}

/** True when credits were reserved for this reference and not yet consumed or released. */
export async function hasOpenReservation(workspaceId: string, ref: Ref) {
  const rows = await refEntries(workspaceId, ref);
  return rows.some((r) => r.type === "reserve") && !rows.some((r) => r.type === "consume" || r.type === "release");
}
