import { and, asc, eq, gte, inArray, lt, or, sql } from "drizzle-orm";
import type { Database } from "@/adapters/db/create-db";
import {
  branchOffers,
  branches,
  charges,
  merchantPreferences,
  merchants,
  saleLines,
  saleOrders,
} from "@/adapters/db/schema";
import { chargeReference } from "@/modules/charges/reference";
import { businessDayRange } from "@/modules/sales/business-day";
import type { CatalogKind } from "./labels";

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
  waitingMinutes: number;
  fulfillment: Exclude<
    (typeof saleOrders.$inferSelect)["fulfillmentStatus"],
    "pending"
  >;
  customerWhatsapp: string;
  accessToken: string;
  paymentConfirmed: boolean;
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
  const [merchant] = await db
    .select({ timezone: merchants.timezone })
    .from(merchants)
    .where(eq(merchants.id, merchantId))
    .limit(1);
  const day = businessDayRange(merchant?.timezone, now);
  const orders = await db
    .select({
      id: saleOrders.id,
      chargeId: saleOrders.chargeId,
      branchName: branches.name,
      confirmedAt: saleOrders.confirmedAt,
      fulfillment: saleOrders.fulfillmentStatus,
      customerWhatsapp: saleOrders.customerWhatsapp,
      accessToken: saleOrders.publicAccessToken,
      chargeStatus: charges.status,
    })
    .from(saleOrders)
    .innerJoin(branches, eq(branches.id, saleOrders.branchId))
    .leftJoin(charges, eq(charges.id, saleOrders.chargeId))
    .where(
      and(
        eq(saleOrders.merchantId, merchantId),
        eq(saleOrders.branchId, branchId),
        eq(saleOrders.origin, "menu"),
        or(
          inArray(saleOrders.fulfillmentStatus, [
            "confirmed",
            "preparing",
            "ready",
          ]),
          and(
            eq(saleOrders.fulfillmentStatus, "delivered"),
            gte(saleOrders.deliveredAt, day.start),
            lt(saleOrders.deliveredAt, day.end),
          ),
        ),
      ),
    )
    .orderBy(asc(saleOrders.confirmedAt), asc(saleOrders.id));

  if (orders.length === 0) return [];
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
    if (
      !order.chargeId ||
      !order.confirmedAt ||
      !order.customerWhatsapp ||
      !order.accessToken ||
      order.fulfillment === "pending"
    ) {
      return [];
    }
    return [
      {
        id: order.id,
        reference: chargeReference(order.chargeId),
        branchName: order.branchName,
        lines: lines
          .filter((line) => line.saleOrderId === order.id)
          .map((line) => ({ name: line.name, quantity: line.quantity })),
        confirmedAt: order.confirmedAt.toISOString(),
        waitingMinutes: Math.max(
          0,
          Math.floor((now.getTime() - order.confirmedAt.getTime()) / 60000),
        ),
        fulfillment: order.fulfillment,
        customerWhatsapp: order.customerWhatsapp,
        accessToken: order.accessToken,
        paymentConfirmed: order.chargeStatus === "paid",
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
        eq(saleOrders.origin, "menu"),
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
            eq(saleOrders.origin, "menu"),
            eq(saleOrders.fulfillmentStatus, "pending"),
            eq(saleOrders.reservationStatus, "released"),
          ),
        )
        .for("update")
        .limit(1);
      if (!order) return { ok: false, error: "not_found" };

      const lines = await tx
        .select()
        .from(saleLines)
        .where(eq(saleLines.saleOrderId, order.id));
      for (const line of lines) {
        if (!line.trackStock) continue;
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
