import { and, eq, isNull, sql } from "drizzle-orm";
import type { Database } from "@/adapters/db/create-db";
import {
  branchOffers,
  branches,
  menuManualPayments,
  saleLines,
  saleOrders,
} from "@/adapters/db/schema";
import { idempotencyKeySchema } from "@/modules/charges/schemas";
import { mergeLines, priceLines, type CheckoutLine } from "./checkout";

export async function checkoutCash(
  db: Database,
  input: {
    merchantId: string;
    branchId: string;
    userId: string;
    idempotencyKey: string;
    lines: CheckoutLine[];
    tenderedCents: number;
  },
) {
  const lines = mergeLines(input.lines);
  if (
    !lines ||
    !idempotencyKeySchema.safeParse(input.idempotencyKey).success ||
    !Number.isSafeInteger(input.tenderedCents) ||
    input.tenderedCents <= 0 ||
    input.tenderedCents > 2147483647
  )
    return { ok: false, error: "invalid" } as const;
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
        const [payment] = await tx
          .select()
          .from(menuManualPayments)
          .where(eq(menuManualPayments.saleOrderId, existing.id))
          .limit(1);
        if (
          existing.origin !== "caja" ||
          existing.paymentMethod !== "cash" ||
          existing.branchId !== input.branchId ||
          payment?.tenderedCents !== input.tenderedCents ||
          previous.length !== lines.length ||
          !lines.every((l) =>
            previous.some(
              (p) =>
                p.productId === l.productId &&
                p.quantity === l.quantity &&
                p.unitPriceCents === l.unitPriceCents,
            ),
          )
        )
          return { ok: false, error: "idempotency_conflict" } as const;
        return {
          ok: true,
          id: existing.id,
          totalCents: existing.totalCents,
          tenderedCents: payment.tenderedCents!,
          changeCents: payment.changeCents!,
          replayed: true,
        } as const;
      }
      const [branch] = await tx
        .select({ id: branches.id })
        .from(branches)
        .where(
          and(
            eq(branches.id, input.branchId),
            eq(branches.merchantId, input.merchantId),
            isNull(branches.disabledAt),
          ),
        )
        .limit(1);
      if (!branch) return { ok: false, error: "stale" } as const;
      const priced = await priceLines(
        tx,
        input.merchantId,
        input.branchId,
        lines,
        "caja",
      );
      if (!priced.ok) return priced;
      if (
        priced.totalCents <= 0 ||
        priced.totalCents > 2147483647 ||
        input.tenderedCents < priced.totalCents
      )
        return { ok: false, error: "invalid" } as const;
      const now = new Date();
      const tracks = priced.lines.some((l) => l.trackStock);
      const [sale] = await tx
        .insert(saleOrders)
        .values({
          merchantId: input.merchantId,
          branchId: input.branchId,
          origin: "caja",
          paymentMethod: "cash",
          totalCents: priced.totalCents,
          idempotencyKey: input.idempotencyKey,
          reservationStatus: tracks ? "consumed" : "none",
        })
        .returning({ id: saleOrders.id });
      await tx
        .insert(saleLines)
        .values(
          priced.lines.map((l, position) => ({
            saleOrderId: sale.id,
            productId: l.productId,
            nameSnapshot: l.name,
            quantity: l.quantity,
            unitPriceCents: l.unitPriceCents,
            lineTotalCents: l.quantity * l.unitPriceCents,
            unitCostCents: l.unitCostCents,
            trackStock: l.trackStock,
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
            quantityOnHand: sql`${branchOffers.quantityOnHand} - ${line.quantity}`,
            updatedAt: now,
          })
          .where(
            and(
              eq(branchOffers.id, line.offerId),
              sql`${branchOffers.quantityOnHand} - ${branchOffers.quantityReserved} >= ${line.quantity}`,
            ),
          )
          .returning({ id: branchOffers.id });
        if (!updated) throw new Error("cash_stock_stale");
      }
      const changeCents = input.tenderedCents - priced.totalCents;
      await tx
        .insert(menuManualPayments)
        .values({
          saleOrderId: sale.id,
          amountCents: priced.totalCents,
          method: "cash",
          tenderedCents: input.tenderedCents,
          changeCents,
          recordedBy: input.userId,
          idempotencyKey: input.idempotencyKey,
        });
      return {
        ok: true,
        id: sale.id,
        totalCents: priced.totalCents,
        tenderedCents: input.tenderedCents,
        changeCents,
        replayed: false,
      } as const;
    });
  } catch (error) {
    if (error instanceof Error && error.message === "cash_stock_stale")
      return { ok: false, error: "stale" } as const;
    throw error;
  }
}
