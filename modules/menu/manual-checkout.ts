import { randomBytes } from "node:crypto";
import { and, eq, isNotNull, isNull, sql } from "drizzle-orm";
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
import {
  mergeLines,
  priceLines,
  type CheckoutLine,
} from "@/modules/register/checkout";
import { menuOrderAmounts } from "./order-amounts";
import { releaseDueManualReservations } from "@/modules/register/reservation";

export async function createManualMenuOrder(
  db: Database,
  input: {
    merchantId: string;
    branchId: string;
    idempotencyKey: string;
    whatsapp: string;
    customerName?: string;
    lines: CheckoutLine[];
    paymentMethod: "cash" | "transfer";
    deliveryMethod: "pickup" | "delivery";
    deliveryAddress: string | null;
    expectedDeliveryFeeCents?: number;
    expectedDepositPercent?: number;
  },
) {
  const whatsapp = normalizeMxPhone(input.whatsapp);
  const customerName = input.customerName?.trim() || null;
  const lines = mergeLines(input.lines);
  const address = input.deliveryAddress?.trim() ?? "";
  if (
    !whatsapp ||
    (customerName !== null && customerName.length > 100) ||
    !lines ||
    !idempotencyKeySchema.safeParse(input.idempotencyKey).success ||
    (input.deliveryMethod === "delivery" &&
      (address.length < 2 || address.length > 500))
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
          existing.origin !== "menu" ||
          existing.branchId !== input.branchId ||
          existing.customerWhatsapp !== whatsapp ||
          existing.customerName !== customerName ||
          existing.paymentMethod !== input.paymentMethod ||
          existing.deliveryMethod !== input.deliveryMethod ||
          (existing.deliveryAddress ?? "") !==
            (input.deliveryMethod === "delivery" ? address : "") ||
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
        return {
          ok: true,
          replayed: true,
          accessToken: existing.publicAccessToken,
          id: existing.id,
          totalCents: existing.totalCents,
        } as const;
      }
      if (!customerName) return { ok: false, error: "invalid" } as const;
      const [branch] = await tx
        .select({
          id: branches.id,
          paused: branches.ordersPausedAt,
          delivery: branches.menuDeliveryEnabled,
          cash: branches.menuCashEnabled,
          transfer: branches.menuTransferEnabled,
          instructions: branches.menuTransferInstructions,
          reservationMinutes: branches.menuReservationMinutes,
        })
        .from(branches)
        .where(
          and(
            eq(branches.id, input.branchId),
            eq(branches.merchantId, input.merchantId),
            isNull(branches.disabledAt),
            isNotNull(branches.menuPublishedAt),
          ),
        )
        .limit(1);
      if (!branch) return { ok: false, error: "unavailable" } as const;
      if (branch.paused) return { ok: false, error: "paused" } as const;
      if (
        (input.deliveryMethod === "delivery" && !branch.delivery) ||
        (input.paymentMethod === "cash" && !branch.cash) ||
        (input.paymentMethod === "transfer" &&
          (!branch.transfer || !branch.instructions?.trim()))
      )
        return { ok: false, error: "unavailable" } as const;
      const priced = await priceLines(
        tx,
        input.merchantId,
        input.branchId,
        lines,
        "menu",
      );
      if (!priced.ok) return priced;
      const [prefs] = await tx
        .select({
          fee: merchantPreferences.deliveryFeeCents,
          percent: merchantPreferences.suggestedDepositPercent,
        })
        .from(merchantPreferences)
        .where(eq(merchantPreferences.merchantId, input.merchantId))
        .limit(1);
      const amounts = menuOrderAmounts({
        subtotalCents: priced.totalCents,
        deliveryFeeCents: prefs?.fee ?? 0,
        delivery: input.deliveryMethod === "delivery",
        suggestedDepositPercent: prefs?.percent ?? 0,
      });
      if (
        (input.expectedDeliveryFeeCents !== undefined &&
          input.expectedDeliveryFeeCents !== (prefs?.fee ?? 0)) ||
        (input.expectedDepositPercent !== undefined &&
          input.expectedDepositPercent !== (prefs?.percent ?? 0))
      )
        return { ok: false, error: "stale", stale: [] } as const;
      if (amounts.totalCents > 2147483647)
        return { ok: false, error: "invalid" } as const;
      const [order] = await tx
        .insert(saleOrders)
        .values({
          merchantId: input.merchantId,
          branchId: input.branchId,
          origin: "menu",
          totalCents: amounts.totalCents,
          paymentMethod: input.paymentMethod,
          reservationStatus: "held",
          reservationExpiresAt: new Date(
            Date.now() + branch.reservationMinutes * 60_000,
          ),
          transferInstructions:
            input.paymentMethod === "transfer" ? branch.instructions : null,
          deliveryMethod: input.deliveryMethod,
          deliveryAddress: input.deliveryMethod === "delivery" ? address : null,
          deliveryFeeCents: amounts.deliveryFeeCents,
          suggestedDepositCents: amounts.suggestedDepositCents,
          idempotencyKey: input.idempotencyKey,
          customerWhatsapp: whatsapp,
          customerName,
          publicAccessToken: randomBytes(16).toString("hex"),
        })
        .returning();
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
      for (const line of priced.lines) {
        if (!line.trackStock) continue;
        const [reserved] = await tx
          .update(branchOffers)
          .set({
            quantityReserved: sql`${branchOffers.quantityReserved} + ${line.quantity}`,
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(branchOffers.id, line.offerId),
              sql`${branchOffers.quantityOnHand} - ${branchOffers.quantityReserved} >= ${line.quantity}`,
            ),
          )
          .returning({ id: branchOffers.id });
        if (!reserved) throw new Error("manual_reservation_stock");
      }
      return {
        ok: true,
        replayed: false,
        accessToken: order.publicAccessToken,
        id: order.id,
        totalCents: order.totalCents,
      } as const;
    });
  } catch (error) {
    if (error instanceof Error && error.message === "manual_reservation_stock")
      return { ok: false, error: "stale", stale: [] } as const;
    throw error;
  }
}
