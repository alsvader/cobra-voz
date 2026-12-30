import { and, eq, inArray, sql } from "drizzle-orm";
import type { Database } from "@/adapters/db/create-db";
import { menuManualPayments, saleOrders } from "@/adapters/db/schema";
import {
  releaseDueManualReservations,
  releaseManualReservation,
} from "@/modules/register/reservation";

/** Los abonos y su saldo se comprueban bajo el bloqueo del pedido. */
export async function recordManualMenuPayment(
  db: Database,
  input: {
    merchantId: string;
    branchId: string;
    userId: string;
    orderId: string;
    idempotencyKey: string;
    amountCents: number;
    method: "cash" | "transfer";
  },
): Promise<
  | { ok: true; balanceCents: number }
  | { ok: false; error: "invalid" | "not_found" | "conflict" }
> {
  if (
    !Number.isSafeInteger(input.amountCents) ||
    input.amountCents <= 0 ||
    !input.idempotencyKey ||
    input.idempotencyKey.length > 128
  )
    return { ok: false, error: "invalid" };
  await releaseDueManualReservations(db, input.merchantId);
  return db.transaction(async (tx) => {
    const [order] = await tx
      .select()
      .from(saleOrders)
      .where(
        and(
          eq(saleOrders.id, input.orderId),
          eq(saleOrders.merchantId, input.merchantId),
          eq(saleOrders.branchId, input.branchId),
          inArray(saleOrders.origin, ["menu", "comanda_caja"]),
        ),
      )
      .for("update")
      .limit(1);
    if (!order || order.cancelledAt || order.paymentMethod === "codi")
      return { ok: false, error: "not_found" } as const;
    if (
      order.reservationStatus === "held" &&
      order.reservationExpiresAt &&
      order.reservationExpiresAt <= new Date()
    )
      await releaseManualReservation(tx, order.id);
    const [existing] = await tx
      .select()
      .from(menuManualPayments)
      .where(
        and(
          eq(menuManualPayments.saleOrderId, order.id),
          eq(menuManualPayments.idempotencyKey, input.idempotencyKey),
        ),
      )
      .limit(1);
    if (
      existing &&
      (existing.amountCents !== input.amountCents ||
        existing.method !== input.method)
    )
      return { ok: false, error: "conflict" } as const;
    const [paid] = await tx
      .select({
        amount: sql<number>`coalesce(sum(${menuManualPayments.amountCents}), 0)::int`,
      })
      .from(menuManualPayments)
      .where(eq(menuManualPayments.saleOrderId, order.id));
    const balance = order.totalCents - (paid?.amount ?? 0);
    if (existing) return { ok: true, balanceCents: balance } as const;
    if (input.amountCents > balance)
      return { ok: false, error: "invalid" } as const;
    await tx.insert(menuManualPayments).values({
      saleOrderId: order.id,
      amountCents: input.amountCents,
      method: input.method,
      recordedBy: input.userId,
      idempotencyKey: input.idempotencyKey,
    });
    return { ok: true, balanceCents: balance - input.amountCents } as const;
  });
}
