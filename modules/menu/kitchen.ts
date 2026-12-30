import {
  and,
  asc,
  desc,
  eq,
  gte,
  inArray,
  isNotNull,
  isNull,
  lt,
  or,
  sql,
} from "drizzle-orm";
import type { Database } from "@/adapters/db/create-db";
import {
  branchOffers,
  branches,
  charges,
  merchantPreferences,
  merchants,
  menuManualPayments,
  paymentIncidents,
  saleLines,
  saleOrders,
} from "@/adapters/db/schema";
import { chargeReference } from "@/modules/charges/reference";
import { businessDayRange } from "@/modules/sales/business-day";
import type { CatalogKind } from "./labels";
import {
  consumeManualReservation,
  releaseDueManualReservations,
  releaseHeldReservation,
  releaseManualReservation,
} from "@/modules/register/reservation";

type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];

export type FulfillmentStep = "preparing" | "ready" | "delivered";

export type KitchenLine = {
  name: string;
  quantity: number;
};

export type KitchenCard = {
  id: string;
  reference: string;
  branchName: string;
  lines: KitchenLine[];
  confirmedAt: string;
  createdAt: string;
  createdAtLabel: string;
  waitingMinutes: number;
  fulfillment: Exclude<
    (typeof saleOrders.$inferSelect)["fulfillmentStatus"],
    never
  >;
  customerWhatsapp: string | null;
  customerName: string | null;
  accessToken: string | null;
  origin: "menu" | "comanda_caja";
  paymentConfirmed: boolean;
  manualPaymentReview: boolean;
  paymentMethod: string;
  totalCents: number;
  paidCents: number;
  deliveryMethod: string;
  deliveryAddress: string | null;
  payments: Array<{
    id: string;
    amountCents: number;
    method: string;
    createdAt: string;
  }>;
};

/**
 * Una comanda por pedido de menú, en la misma transacción que acredita el pago.
 * Si ya estaba confirmada, no hace nada.
 */
export async function openMenuComanda(
  tx: Tx,
  chargeId: string,
  now: Date,
): Promise<boolean> {
  const [order] = await tx
    .select()
    .from(saleOrders)
    .where(
      and(
        eq(saleOrders.chargeId, chargeId),
        eq(saleOrders.origin, "menu"),
        isNull(saleOrders.cancelledAt),
        eq(saleOrders.fulfillmentStatus, "pending"),
      ),
    )
    .for("update")
    .limit(1);
  if (!order) return false;
  // Compatibilidad con pedidos CoDi creados sin apartado antes de restaurar el flujo.
  if (order.reservationStatus === "none") {
    try {
      await tx.transaction(async (savepoint) => {
        const lines = await savepoint
          .select()
          .from(saleLines)
          .where(
            and(
              eq(saleLines.saleOrderId, order.id),
              eq(saleLines.trackStock, true),
            ),
          );
        for (const line of lines) {
          const [updated] = await savepoint
            .update(branchOffers)
            .set({
              quantityOnHand: sql`${branchOffers.quantityOnHand} - ${line.quantity}`,
              updatedAt: now,
            })
            .where(
              and(
                eq(branchOffers.merchantId, order.merchantId),
                eq(branchOffers.branchId, order.branchId),
                eq(branchOffers.productId, line.productId),
                sql`${branchOffers.quantityOnHand} - ${branchOffers.quantityReserved} >= ${line.quantity}`,
              ),
            )
            .returning({ id: branchOffers.id });
          if (!updated) throw new Error("menu_stock_unavailable");
        }
        if (lines.length > 0) {
          await savepoint
            .update(saleOrders)
            .set({ reservationStatus: "consumed" })
            .where(eq(saleOrders.id, order.id));
        }
      });
    } catch (error) {
      if (error instanceof Error && error.message === "menu_stock_unavailable")
        return false;
      throw error;
    }
  }
  const [opened] = await tx
    .update(saleOrders)
    .set({
      fulfillmentStatus: "confirmed",
      confirmedAt: now,
      updatedAt: now,
    })
    .where(
      and(
        eq(saleOrders.chargeId, chargeId),
        eq(saleOrders.origin, "menu"),
        isNull(saleOrders.cancelledAt),
        eq(saleOrders.fulfillmentStatus, "pending"),
      ),
    )
    .returning({ id: saleOrders.id });
  return Boolean(opened);
}

export async function listKitchen(
  db: Database,
  merchantId: string,
  branchId: string,
  now: Date = new Date(),
): Promise<KitchenCard[]> {
  await releaseDueManualReservations(db, merchantId);
  const [merchant] = await db
    .select({ timezone: merchants.timezone })
    .from(merchants)
    .where(eq(merchants.id, merchantId))
    .limit(1);
  const day = businessDayRange(merchant?.timezone, now);
  const receivedDate = new Intl.DateTimeFormat("es-MX", {
    timeZone: day.timeZone,
    dateStyle: "medium",
    timeStyle: "short",
  });
  const orders = await db
    .select({
      id: saleOrders.id,
      origin: saleOrders.origin,
      chargeId: saleOrders.chargeId,
      branchName: branches.name,
      confirmedAt: saleOrders.confirmedAt,
      fulfillment: saleOrders.fulfillmentStatus,
      customerWhatsapp: saleOrders.customerWhatsapp,
      customerName: saleOrders.customerName,
      accessToken: saleOrders.publicAccessToken,
      chargeStatus: charges.status,
      paymentMethod: saleOrders.paymentMethod,
      reservationStatus: saleOrders.reservationStatus,
      totalCents: saleOrders.totalCents,
      createdAt: saleOrders.createdAt,
      deliveryMethod: saleOrders.deliveryMethod,
      deliveryAddress: saleOrders.deliveryAddress,
    })
    .from(saleOrders)
    .innerJoin(branches, eq(branches.id, saleOrders.branchId))
    .leftJoin(charges, eq(charges.id, saleOrders.chargeId))
    .where(
      and(
        eq(saleOrders.merchantId, merchantId),
        eq(saleOrders.branchId, branchId),
        inArray(saleOrders.origin, ["menu", "comanda_caja"]),
        isNull(saleOrders.cancelledAt),
        or(
          and(
            eq(saleOrders.fulfillmentStatus, "pending"),
            or(
              inArray(saleOrders.paymentMethod, [
                "cash",
                "transfer",
                "pending",
              ]),
              eq(charges.status, "paid"),
              sql`exists (select 1 from ${paymentIncidents} where ${paymentIncidents.chargeId} = ${saleOrders.chargeId} and ${paymentIncidents.type} = 'review_payment' and ${paymentIncidents.status} in ('open', 'investigating'))`,
            ),
          ),
          inArray(saleOrders.fulfillmentStatus, [
            "confirmed",
            "preparing",
            "ready",
          ]),
          and(
            eq(saleOrders.fulfillmentStatus, "delivered"),
            or(
              and(
                gte(saleOrders.deliveredAt, day.start),
                lt(saleOrders.deliveredAt, day.end),
              ),
              and(
                inArray(saleOrders.paymentMethod, [
                  "cash",
                  "transfer",
                  "pending",
                ]),
                sql`(select coalesce(sum(${menuManualPayments.amountCents}), 0) from ${menuManualPayments} where ${menuManualPayments.saleOrderId} = ${saleOrders.id}) < ${saleOrders.totalCents}`,
              ),
            ),
          ),
        ),
      ),
    )
    .orderBy(desc(saleOrders.createdAt), desc(saleOrders.id));

  if (orders.length === 0) return [];
  const manual = await db
    .select({
      orderId: menuManualPayments.saleOrderId,
      id: menuManualPayments.id,
      amount: menuManualPayments.amountCents,
      method: menuManualPayments.method,
      createdAt: menuManualPayments.createdAt,
    })
    .from(menuManualPayments)
    .where(
      inArray(
        menuManualPayments.saleOrderId,
        orders.map((order) => order.id),
      ),
    )
    .orderBy(asc(menuManualPayments.createdAt));
  const lines = await db
    .select({
      saleOrderId: saleLines.saleOrderId,
      name: saleLines.nameSnapshot,
      quantity: saleLines.quantity,
      position: saleLines.position,
    })
    .from(saleLines)
    .where(
      inArray(
        saleLines.saleOrderId,
        orders.map((order) => order.id),
      ),
    )
    .orderBy(asc(saleLines.position));

  return orders.flatMap((order) => {
    if (order.origin !== "menu" && order.origin !== "comanda_caja") return [];
    const payments = manual.filter((p) => p.orderId === order.id);
    const paidCents = payments.reduce(
      (sum, payment) => sum + payment.amount,
      0,
    );
    return [
      {
        id: order.id,
        origin: order.origin,
        reference: chargeReference(order.chargeId ?? order.id),
        branchName: order.branchName,
        lines: lines
          .filter((line) => line.saleOrderId === order.id)
          .map((line) => ({ name: line.name, quantity: line.quantity })),
        confirmedAt: (order.confirmedAt ?? order.createdAt).toISOString(),
        createdAt: order.createdAt.toISOString(),
        createdAtLabel: receivedDate.format(order.createdAt),
        waitingMinutes: Math.max(
          0,
          Math.floor(
            (now.getTime() - (order.confirmedAt ?? order.createdAt).getTime()) /
              60000,
          ),
        ),
        fulfillment: order.fulfillment,
        customerWhatsapp: order.customerWhatsapp,
        customerName: order.customerName,
        manualPaymentReview:
          order.paymentMethod !== "codi" &&
          order.reservationStatus === "released" &&
          order.fulfillment === "pending" &&
          paidCents > 0,
        accessToken: order.accessToken,
        paymentConfirmed:
          order.paymentMethod === "codi"
            ? order.chargeStatus === "paid"
            : paidCents >= order.totalCents,
        paymentMethod: order.paymentMethod,
        totalCents: order.totalCents,
        paidCents,
        payments: payments.map((payment) => ({
          id: payment.id,
          amountCents: payment.amount,
          method: payment.method,
          createdAt: payment.createdAt.toISOString(),
        })),
        deliveryMethod: order.deliveryMethod,
        deliveryAddress: order.deliveryAddress,
      },
    ];
  });
}

export async function advanceKitchenOrder(
  db: Database,
  input: {
    merchantId: string;
    branchId: string;
    orderId: string;
    step: FulfillmentStep;
    now?: Date;
  },
): Promise<{ ok: true; fulfillment: FulfillmentStep } | { ok: false }> {
  const now = input.now ?? new Date();
  const [order] = await db
    .select({
      fulfillment: saleOrders.fulfillmentStatus,
      confirmedAt: saleOrders.confirmedAt,
      preparingAt: saleOrders.preparingAt,
    })
    .from(saleOrders)
    .where(
      and(
        eq(saleOrders.id, input.orderId),
        eq(saleOrders.merchantId, input.merchantId),
        eq(saleOrders.branchId, input.branchId),
        inArray(saleOrders.origin, ["menu", "comanda_caja"]),
        isNull(saleOrders.cancelledAt),
      ),
    )
    .limit(1);
  if (!order || order.fulfillment === "pending" || !order.confirmedAt) {
    return { ok: false };
  }

  const patch = stepPatch(order.fulfillment, input.step, now);
  if (!patch) return { ok: false };
  const [updated] = await db
    .update(saleOrders)
    .set({ ...patch, updatedAt: now })
    .where(
      and(
        eq(saleOrders.id, input.orderId),
        eq(saleOrders.fulfillmentStatus, order.fulfillment),
        isNull(saleOrders.cancelledAt),
      ),
    )
    .returning({ fulfillment: saleOrders.fulfillmentStatus });
  if (
    !updated ||
    updated.fulfillment === "pending" ||
    updated.fulfillment === "confirmed"
  ) {
    return { ok: false };
  }
  return { ok: true, fulfillment: updated.fulfillment };
}

function stepPatch(
  current: Exclude<
    (typeof saleOrders.$inferSelect)["fulfillmentStatus"],
    "pending"
  >,
  step: FulfillmentStep,
  now: Date,
): {
  fulfillmentStatus: FulfillmentStep;
  preparingAt?: Date;
  readyAt?: Date;
  deliveredAt?: Date;
} | null {
  if (step === "preparing" && current === "confirmed") {
    return { fulfillmentStatus: "preparing", preparingAt: now };
  }
  if (
    step === "ready" &&
    (current === "confirmed" || current === "preparing")
  ) {
    return { fulfillmentStatus: "ready", readyAt: now };
  }
  if (step === "delivered" && current === "ready") {
    return { fulfillmentStatus: "delivered", deliveredAt: now };
  }
  return null;
}

/**
 * Pago tardío que quedó en revisión. Entra a cocina solo si todavía hay
 * unidades y el personal lo confirma. No cambia el estado del pago.
 */
export async function acceptReviewedMenuOrder(
  db: Database,
  input: { merchantId: string; branchId: string; orderId: string; now?: Date },
): Promise<{ ok: true } | { ok: false; error: "not_found" | "stock" }> {
  const now = input.now ?? new Date();
  await releaseDueManualReservations(db, input.merchantId);
  try {
    return await db.transaction(async (tx) => {
      const [order] = await tx
        .select()
        .from(saleOrders)
        .where(
          and(
            eq(saleOrders.id, input.orderId),
            eq(saleOrders.merchantId, input.merchantId),
            eq(saleOrders.branchId, input.branchId),
            inArray(saleOrders.origin, ["menu", "comanda_caja"]),
            isNull(saleOrders.cancelledAt),
            eq(saleOrders.fulfillmentStatus, "pending"),
            or(
              eq(saleOrders.reservationStatus, "released"),
              eq(saleOrders.reservationStatus, "none"),
              and(
                inArray(saleOrders.paymentMethod, [
                  "cash",
                  "transfer",
                  "pending",
                ]),
                eq(saleOrders.reservationStatus, "held"),
              ),
            ),
          ),
        )
        .for("update")
        .limit(1);
      if (!order) return { ok: false, error: "not_found" };
      if (
        order.paymentMethod !== "codi" &&
        order.reservationStatus === "held" &&
        order.reservationExpiresAt &&
        order.reservationExpiresAt <= now
      ) {
        await releaseManualReservation(tx, order.id);
        order.reservationStatus = "released";
      }
      if (
        order.paymentMethod !== "codi" &&
        order.reservationStatus === "held"
      ) {
        const untrackedLines = await tx
          .select()
          .from(saleLines)
          .where(
            and(
              eq(saleLines.saleOrderId, order.id),
              eq(saleLines.trackStock, false),
            ),
          );
        for (const line of untrackedLines) {
          const [offer] = await tx
            .select({
              id: branchOffers.id,
              trackStock: branchOffers.trackStock,
            })
            .from(branchOffers)
            .where(
              and(
                eq(branchOffers.merchantId, order.merchantId),
                eq(branchOffers.branchId, order.branchId),
                eq(branchOffers.productId, line.productId),
              ),
            )
            .for("update");
          if (!offer) throw new Error("stock");
          if (!offer.trackStock) continue;
          const [reserved] = await tx
            .update(branchOffers)
            .set({
              quantityReserved: sql`${branchOffers.quantityReserved} + ${line.quantity}`,
              updatedAt: now,
            })
            .where(
              and(
                eq(branchOffers.id, offer.id),
                sql`${branchOffers.quantityOnHand} - ${branchOffers.quantityReserved} >= ${line.quantity}`,
              ),
            )
            .returning({ id: branchOffers.id });
          if (!reserved) throw new Error("stock");
          await tx
            .update(saleLines)
            .set({ trackStock: true })
            .where(eq(saleLines.id, line.id));
        }
        await consumeManualReservation(tx, order.id);
        await tx
          .update(saleOrders)
          .set({
            fulfillmentStatus: "confirmed",
            confirmedAt: now,
            updatedAt: now,
          })
          .where(eq(saleOrders.id, order.id));
        return { ok: true };
      }
      if (
        order.paymentMethod === "codi" &&
        order.reservationStatus !== "released"
      ) {
        const [charge] = order.chargeId
          ? await tx
              .select({ status: charges.status })
              .from(charges)
              .where(eq(charges.id, order.chargeId))
              .limit(1)
          : [];
        if (!charge || !["paid", "incident"].includes(charge.status))
          return { ok: false, error: "not_found" };
      }
      if (
        order.paymentMethod === "codi" &&
        order.reservationStatus === "released"
      ) {
        const [incident] = order.chargeId
          ? await tx
              .select({ id: paymentIncidents.id })
              .from(paymentIncidents)
              .where(
                and(
                  eq(paymentIncidents.chargeId, order.chargeId),
                  eq(paymentIncidents.type, "review_payment"),
                  inArray(paymentIncidents.status, ["open", "investigating"]),
                ),
              )
              .limit(1)
          : [];
        if (!incident) return { ok: false, error: "not_found" };
      }

      const lines = await tx
        .select()
        .from(saleLines)
        .where(eq(saleLines.saleOrderId, order.id))
        .orderBy(asc(saleLines.productId));
      for (const line of lines) {
        const [offer] = await tx
          .select({ trackStock: branchOffers.trackStock })
          .from(branchOffers)
          .where(
            and(
              eq(branchOffers.merchantId, order.merchantId),
              eq(branchOffers.branchId, order.branchId),
              eq(branchOffers.productId, line.productId),
            ),
          )
          .for("update")
          .limit(1);
        if (!offer) throw new Error("stock");
        if (offer.trackStock !== line.trackStock)
          await tx
            .update(saleLines)
            .set({ trackStock: offer.trackStock })
            .where(eq(saleLines.id, line.id));
        if (!offer.trackStock) continue;
        const [updated] = await tx
          .update(branchOffers)
          .set({
            quantityOnHand: sql`${branchOffers.quantityOnHand} - ${line.quantity}`,
            updatedAt: now,
          })
          .where(
            and(
              eq(branchOffers.merchantId, order.merchantId),
              eq(branchOffers.branchId, order.branchId),
              eq(branchOffers.productId, line.productId),
              isNotNull(branchOffers.quantityOnHand),
              sql`${branchOffers.quantityOnHand} - ${branchOffers.quantityReserved} >= ${line.quantity}`,
            ),
          )
          .returning({ id: branchOffers.id });
        if (!updated) throw new Error("stock");
      }

      await tx
        .update(saleOrders)
        .set({
          fulfillmentStatus: "confirmed",
          confirmedAt: now,
          ...(order.paymentMethod !== "codi" ||
          order.reservationStatus === "none"
            ? { reservationStatus: "consumed" as const }
            : {}),
          updatedAt: now,
        })
        .where(eq(saleOrders.id, order.id));
      return { ok: true };
    });
  } catch (error) {
    if (error instanceof Error && error.message === "stock") {
      return { ok: false, error: "stock" };
    }
    throw error;
  }
}

export async function kitchenCatalogKind(
  db: Database,
  merchantId: string,
): Promise<CatalogKind> {
  const [prefs] = await db
    .select({ kind: merchantPreferences.publicCatalogKind })
    .from(merchantPreferences)
    .where(eq(merchantPreferences.merchantId, merchantId))
    .limit(1);
  return prefs?.kind === "catalog" ? "catalog" : "menu";
}

/** Cancela una sola vez y devuelve las existencias descontadas al confirmar. */
export async function cancelMenuOrder(
  db: Database,
  input: { merchantId: string; branchId: string; orderId: string },
) {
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
          isNull(saleOrders.cancelledAt),
        ),
      )
      .for("update")
      .limit(1);
    if (!order || order.fulfillmentStatus === "delivered")
      return { ok: false } as const;
    if (order.reservationStatus === "held" && order.chargeId)
      await releaseHeldReservation(tx, order.chargeId);
    if (order.reservationStatus === "held" && order.paymentMethod !== "codi")
      await releaseManualReservation(tx, order.id);
    if (
      order.reservationStatus === "consumed" ||
      (order.paymentMethod === "codi" &&
        order.reservationStatus === "released" &&
        order.confirmedAt != null)
    ) {
      const lines = await tx
        .select()
        .from(saleLines)
        .where(
          and(
            eq(saleLines.saleOrderId, order.id),
            eq(saleLines.trackStock, true),
          ),
        );
      for (const line of lines) {
        const [restored] = await tx
          .update(branchOffers)
          .set({
            quantityOnHand: sql`${branchOffers.quantityOnHand} + ${line.quantity}`,
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(branchOffers.merchantId, order.merchantId),
              eq(branchOffers.branchId, order.branchId),
              eq(branchOffers.productId, line.productId),
              isNotNull(branchOffers.quantityOnHand),
            ),
          )
          .returning({ id: branchOffers.id });
        if (!restored) throw new Error("stock_restore_failed");
      }
    }
    await tx
      .update(saleOrders)
      .set({
        cancelledAt: new Date(),
        updatedAt: new Date(),
        ...(order.reservationStatus === "consumed"
          ? { reservationStatus: "released" as const }
          : {}),
      })
      .where(eq(saleOrders.id, order.id));
    return { ok: true } as const;
  });
}
