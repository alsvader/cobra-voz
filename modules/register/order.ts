import { randomBytes } from "node:crypto";
import { and, eq, isNull, sql } from "drizzle-orm";
import type { Database } from "@/adapters/db/create-db";
import {
  branches,
  branchOffers,
  merchantPreferences,
  saleLines,
  saleOrders,
} from "@/adapters/db/schema";
import { normalizeMxPhone } from "@/modules/charges/phone";
import { idempotencyKeySchema } from "@/modules/charges/schemas";
import { mergeLines, priceLines, type CheckoutLine } from "./checkout";
import { releaseDueManualReservations } from "./reservation";

export async function createRegisterOrder(
  db: Database,
  input: {
    merchantId: string;
    branchId: string;
    idempotencyKey: string;
    lines: CheckoutLine[];
    customerName: string;
    whatsapp?: string;
    deliveryMethod: "pickup" | "delivery";
    deliveryAddress?: string;
    expectedDeliveryFeeCents: number;
  },
) {
  const lines = mergeLines(input.lines);
  const name = input.customerName.trim();
  const phone = input.whatsapp?.trim()
    ? normalizeMxPhone(input.whatsapp)
    : null;
  const address =
    input.deliveryMethod === "delivery"
      ? (input.deliveryAddress ?? "").trim()
      : null;
  if (
    !lines ||
    !idempotencyKeySchema.safeParse(input.idempotencyKey).success ||
    !name ||
    name.length > 100 ||
    (input.whatsapp?.trim() && !phone) ||
    (input.deliveryMethod === "delivery" &&
      (!address || address.length < 2 || address.length > 500))
  )
    return { ok: false, error: "invalid" } as const;
  await releaseDueManualReservations(db, input.merchantId);
  try {
    return await db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtext(${input.merchantId}), hashtext(${input.idempotencyKey}))`,
      );
      const [existing] = await tx
        .select()
        .from(saleOrders)
        .where(
          and(
            eq(saleOrders.merchantId, input.merchantId),
            eq(saleOrders.idempotencyKey, input.idempotencyKey),
          ),
        )
        .limit(1);
      if (existing) {
        const previous = await tx
          .select()
          .from(saleLines)
          .where(eq(saleLines.saleOrderId, existing.id));
        if (
          existing.origin !== "comanda_caja" ||
          existing.branchId !== input.branchId ||
          existing.customerName !== name ||
          existing.customerWhatsapp !== phone ||
          existing.deliveryMethod !== input.deliveryMethod ||
          existing.deliveryAddress !== address ||
          existing.deliveryFeeCents !== input.expectedDeliveryFeeCents ||
          previous.length !== lines.length ||
          !lines.every((line) =>
            previous.some(
              (p) =>
                p.productId === line.productId &&
                p.quantity === line.quantity &&
                p.unitPriceCents === line.unitPriceCents,
            ),
          )
        )
          return { ok: false, error: "idempotency_conflict" } as const;
        return { ok: true, id: existing.id, replayed: true } as const;
      }
      const [branch] = await tx
        .select({
          id: branches.id,
          reservationMinutes: branches.menuReservationMinutes,
        })
        .from(branches)
        .where(
          and(
            eq(branches.id, input.branchId),
            eq(branches.merchantId, input.merchantId),
            isNull(branches.disabledAt),
          ),
        )
        .limit(1);
      if (!branch) return { ok: false, error: "unavailable" } as const;
      const priced = await priceLines(
        tx,
        input.merchantId,
        input.branchId,
        lines,
        "caja",
      );
      if (!priced.ok) return priced;
      const [prefs] = await tx
        .select({ fee: merchantPreferences.deliveryFeeCents })
        .from(merchantPreferences)
        .where(eq(merchantPreferences.merchantId, input.merchantId))
        .limit(1);
      const fee = input.deliveryMethod === "delivery" ? (prefs?.fee ?? 0) : 0;
      if (fee !== input.expectedDeliveryFeeCents)
        return { ok: false, error: "stale", stale: [] } as const;
      const totalCents = priced.totalCents + fee;
      if (totalCents > 2147483647)
        return { ok: false, error: "invalid" } as const;
      const now = new Date();
      const [order] = await tx
        .insert(saleOrders)
        .values({
          merchantId: input.merchantId,
          branchId: input.branchId,
          origin: "comanda_caja",
          totalCents,
          deliveryFeeCents: fee,
          paymentMethod: "pending",
          reservationStatus: "held",
          reservationExpiresAt: new Date(
            now.getTime() + branch.reservationMinutes * 60_000,
          ),
          idempotencyKey: input.idempotencyKey,
          customerName: name,
          customerWhatsapp: phone,
          publicAccessToken: randomBytes(16).toString("hex"),
          deliveryMethod: input.deliveryMethod,
          deliveryAddress: address,
          fulfillmentStatus: "pending",
        })
        .returning({ id: saleOrders.id });
      await tx.insert(saleLines).values(
        priced.lines.map((line, position) => ({
          saleOrderId: order.id,
          productId: line.productId,
          nameSnapshot: line.name,
          quantity: line.quantity,
          unitPriceCents: line.unitPriceCents,
          lineTotalCents: line.quantity * line.unitPriceCents,
          unitCostCents: line.unitCostCents,
          trackStock: line.trackStock,
          position,
        })),
      );
      for (const line of [...priced.lines].sort((a, b) =>
        a.productId.localeCompare(b.productId),
      )) {
        if (!line.trackStock) continue;
        const [updated] = await tx
          .update(branchOffers)
          .set({
            quantityReserved: sql`${branchOffers.quantityReserved} + ${line.quantity}`,
            updatedAt: now,
          })
          .where(
            and(
              eq(branchOffers.id, line.offerId),
              sql`${branchOffers.quantityOnHand} - ${branchOffers.quantityReserved} >= ${line.quantity}`,
            ),
          )
          .returning({ id: branchOffers.id });
        if (!updated) throw new Error("order_stock_unavailable");
      }
      return { ok: true, id: order.id, replayed: false } as const;
    });
  } catch (error) {
    if (error instanceof Error && error.message === "order_stock_unavailable")
      return { ok: false, error: "stale", stale: [] } as const;
    throw error;
  }
}
