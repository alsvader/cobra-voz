import { and, eq, inArray, isNull, lte, sql } from "drizzle-orm";
import type { Database } from "@/adapters/db/create-db";
import {
  branchOffers,
  charges,
  saleLines,
  saleOrders,
} from "@/adapters/db/schema";

type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];

/** Vigencia comercial del apartado. No es la vigencia del QR. */
export const RESERVATION_MS = 10 * 60 * 1000;

/**
 * Consume el apartado una sola vez. Si ya no está `held`, no toca existencias.
 * Si las unidades no alcanzan, lanza para revertir el pago junto con el apartado.
 */
export async function consumeHeldReservation(
  tx: Tx,
  chargeId: string,
): Promise<boolean> {
  const [order] = await tx
    .update(saleOrders)
    .set({ reservationStatus: "consumed", updatedAt: new Date() })
    .where(
      and(
        eq(saleOrders.chargeId, chargeId),
        eq(saleOrders.reservationStatus, "held"),
      ),
    )
    .returning();
  if (!order) return false;

  const lines = await tx
    .select()
    .from(saleLines)
    .where(
      and(eq(saleLines.saleOrderId, order.id), eq(saleLines.trackStock, true)),
    );
  for (const line of lines) {
    const [updated] = await tx
      .update(branchOffers)
      .set({
        quantityOnHand: sql`${branchOffers.quantityOnHand} - ${line.quantity}`,
        quantityReserved: sql`${branchOffers.quantityReserved} - ${line.quantity}`,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(branchOffers.merchantId, order.merchantId),
          eq(branchOffers.branchId, order.branchId),
          eq(branchOffers.productId, line.productId),
          sql`${branchOffers.quantityReserved} >= ${line.quantity}`,
          sql`${branchOffers.quantityOnHand} >= ${line.quantity}`,
        ),
      )
      .returning({ id: branchOffers.id });
    if (!updated) {
      throw new Error("reservation_consume_failed");
    }
  }
  return true;
}

/** Devuelve las unidades apartadas una sola vez. */
export async function releaseHeldReservation(
  tx: Tx,
  chargeId: string,
): Promise<boolean> {
  const [order] = await tx
    .update(saleOrders)
    .set({ reservationStatus: "released", updatedAt: new Date() })
    .where(
      and(
        eq(saleOrders.chargeId, chargeId),
        eq(saleOrders.reservationStatus, "held"),
      ),
    )
    .returning();
  if (!order) return false;

  await returnReservedUnits(tx, order);
  return true;
}

/** Solo para una intención nueva que nunca quedó asociada a un cobro. */
export async function releaseUnchargedReservation(
  tx: Tx,
  saleId: string,
): Promise<boolean> {
  const [order] = await tx
    .update(saleOrders)
    .set({ reservationStatus: "released", updatedAt: new Date() })
    .where(
      and(
        eq(saleOrders.id, saleId),
        eq(saleOrders.reservationStatus, "held"),
        eq(saleOrders.atomicChargeLink, true),
        isNull(saleOrders.chargeId),
      ),
    )
    .returning();
  if (!order) return false;
  await returnReservedUnits(tx, order);
  return true;
}

async function returnReservedUnits(
  tx: Tx,
  order: typeof saleOrders.$inferSelect,
) {
  const lines = await tx
    .select()
    .from(saleLines)
    .where(
      and(eq(saleLines.saleOrderId, order.id), eq(saleLines.trackStock, true)),
    );
  for (const line of lines) {
    const [updated] = await tx
      .update(branchOffers)
      .set({
        quantityReserved: sql`${branchOffers.quantityReserved} - ${line.quantity}`,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(branchOffers.merchantId, order.merchantId),
          eq(branchOffers.branchId, order.branchId),
          eq(branchOffers.productId, line.productId),
          sql`${branchOffers.quantityReserved} >= ${line.quantity}`,
        ),
      )
      .returning({ id: branchOffers.id });
    if (!updated) throw new Error("reservation_release_failed");
  }
}

/** Libera el apartado de un pedido manual vencido o cancelado. */
export async function releaseManualReservation(
  tx: Tx,
  orderId: string,
): Promise<boolean> {
  const [order] = await tx
    .update(saleOrders)
    .set({ reservationStatus: "released", updatedAt: new Date() })
    .where(
      and(
        eq(saleOrders.id, orderId),
        inArray(saleOrders.origin, ["menu", "comanda_caja"]),
        eq(saleOrders.reservationStatus, "held"),
        inArray(saleOrders.paymentMethod, ["cash", "transfer", "pending"]),
      ),
    )
    .returning();
  if (!order) return false;
  await returnReservedUnits(tx, order);
  return true;
}

/** Libera apartados manuales vencidos bajo bloqueo del pedido. */
export async function releaseDueManualReservations(
  db: Database,
  merchantId?: string,
): Promise<void> {
  const now = new Date();
  const due = await db
    .select({ id: saleOrders.id })
    .from(saleOrders)
    .where(
      and(
        eq(saleOrders.reservationStatus, "held"),
        inArray(saleOrders.origin, ["menu", "comanda_caja"]),
        inArray(saleOrders.paymentMethod, ["cash", "transfer", "pending"]),
        lte(saleOrders.reservationExpiresAt, now),
        merchantId ? eq(saleOrders.merchantId, merchantId) : undefined,
      ),
    );
  for (const order of due) {
    await db.transaction(async (tx) => {
      const [locked] = await tx
        .select({ id: saleOrders.id })
        .from(saleOrders)
        .where(
          and(
            eq(saleOrders.id, order.id),
            eq(saleOrders.reservationStatus, "held"),
            lte(saleOrders.reservationExpiresAt, now),
          ),
        )
        .for("update");
      if (locked) await releaseManualReservation(tx, order.id);
    });
  }
}

/** Confirma el apartado manual sin descontar dos veces. */
export async function consumeManualReservation(
  tx: Tx,
  orderId: string,
): Promise<boolean> {
  const [order] = await tx
    .update(saleOrders)
    .set({ reservationStatus: "consumed", updatedAt: new Date() })
    .where(
      and(
        eq(saleOrders.id, orderId),
        inArray(saleOrders.origin, ["menu", "comanda_caja"]),
        eq(saleOrders.reservationStatus, "held"),
        inArray(saleOrders.paymentMethod, ["cash", "transfer", "pending"]),
      ),
    )
    .returning();
  if (!order) return false;
  const lines = await tx
    .select()
    .from(saleLines)
    .where(
      and(eq(saleLines.saleOrderId, orderId), eq(saleLines.trackStock, true)),
    );
  for (const line of lines) {
    const [updated] = await tx
      .update(branchOffers)
      .set({
        quantityOnHand: sql`${branchOffers.quantityOnHand} - ${line.quantity}`,
        quantityReserved: sql`${branchOffers.quantityReserved} - ${line.quantity}`,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(branchOffers.merchantId, order.merchantId),
          eq(branchOffers.branchId, order.branchId),
          eq(branchOffers.productId, line.productId),
          sql`${branchOffers.quantityReserved} >= ${line.quantity}`,
          sql`${branchOffers.quantityOnHand} >= ${line.quantity}`,
        ),
      )
      .returning({ id: branchOffers.id });
    if (!updated) throw new Error("reservation_consume_failed");
  }
  return true;
}

/**
 * Un segundo pago, o un pago que llega después de liberar, no acredita otra venta.
 * Bloquea la fila del pedido para que el vencimiento no libere en paralelo.
 */
export async function salePaymentNeedsReview(
  tx: Tx,
  chargeId: string,
): Promise<boolean> {
  const [sale] = await tx
    .select({
      status: saleOrders.reservationStatus,
      cancelledAt: saleOrders.cancelledAt,
    })
    .from(saleOrders)
    .where(eq(saleOrders.chargeId, chargeId))
    .for("update");
  if (!sale) return false;

  const [row] = await tx
    .select({ status: charges.status })
    .from(charges)
    .where(eq(charges.id, chargeId))
    .for("update")
    .limit(1);

  return (
    row?.status === "paid" ||
    sale.status === "released" ||
    sale.cancelledAt != null
  );
}
