import { and, eq, isNotNull, isNull, lte, or, sql } from "drizzle-orm";
import type { Database } from "@/adapters/db/create-db";
import { charges, saleOrders } from "@/adapters/db/schema";
import type { PeyAdapter } from "@/adapters/pey/types";
import { closeCharge, loadSettledCharge } from "@/modules/charges/service";
import { reconcileCharge } from "@/modules/payments/reconcile";
import {
  releaseHeldReservation,
  releaseUnchargedReservation,
  releaseDueManualReservations,
} from "./reservation";

type Deps = { db: Database; pey: PeyAdapter; now?: () => Date };

export type ReviewResult =
  | { action: "none" }
  | { action: "kept" }
  | { action: "released" }
  | { action: "paid" };

/**
 * Consulta a Pey antes de devolver unidades. Si la consulta no es concluyente
 * o el pago sigue en proceso, el apartado se queda.
 */
export async function reviewSaleReservation(
  deps: Deps,
  merchantId: string,
  chargeId: string,
  options: { force?: boolean } = {},
): Promise<ReviewResult> {
  const now = (deps.now ?? (() => new Date()))();
  const [sale] = await deps.db
    .select()
    .from(saleOrders)
    .where(
      and(
        eq(saleOrders.merchantId, merchantId),
        eq(saleOrders.chargeId, chargeId),
      ),
    )
    .limit(1);
  if (!sale || sale.reservationStatus !== "held") return { action: "none" };
  if (
    !options.force &&
    sale.reservationExpiresAt &&
    sale.reservationExpiresAt > now
  ) {
    return { action: "none" };
  }

  const settled = await loadSettledCharge(deps, merchantId, chargeId);
  if (!settled) return { action: "kept" };
  if (
    settled.charge.status === "created" ||
    (settled.charge.status === "qr_uncertain" &&
      settled.charge.creationResult !== "rejected")
  )
    return { action: "kept" };

  const queried = await reconcileCharge(deps, merchantId, chargeId);
  if (!queried.ok && queried.error === "unavailable") return { action: "kept" };
  if (queried.ok && queried.charge.status === "paid") return { action: "paid" };

  if (settled.peyPaymentLinkId) {
    const link = await deps.pey.queryPaymentLink(settled.peyPaymentLinkId);
    if (link.status === "unavailable") return { action: "kept" };
    if (link.state === "processing" || link.state === "partial") {
      return { action: "kept" };
    }
  }

  const released = await deps.db.transaction(async (tx) =>
    releaseHeldReservation(tx, chargeId),
  );
  if (!released) return { action: "paid" };

  if (queried.ok && queried.charge.status === "waiting_payment") {
    await closeCharge(deps, merchantId, chargeId);
  }
  return { action: "released" };
}

/** Apartados vencidos. Lo llama la pasada de conciliación. */
export async function reviewDueReservations(
  deps: Deps,
  options: { merchantId?: string } = {},
): Promise<number> {
  await releaseDueManualReservations(deps.db, options.merchantId);
  const now = (deps.now ?? (() => new Date()))();
  const orphans = await deps.db
    .select({ id: saleOrders.id })
    .from(saleOrders)
    .where(
      and(
        eq(saleOrders.reservationStatus, "held"),
        options.merchantId
          ? eq(saleOrders.merchantId, options.merchantId)
          : undefined,
        lte(saleOrders.reservationExpiresAt, now),
        isNull(saleOrders.chargeId),
        or(
          eq(saleOrders.atomicChargeLink, true),
          sql`exists (select 1 from ${charges} where ${charges.merchantId} = ${saleOrders.merchantId} and ${charges.idempotencyKey} = ${saleOrders.idempotencyKey} and ${charges.branchId} = ${saleOrders.branchId} and ${charges.amountCents} = ${saleOrders.totalCents} and ${charges.collectionMethod} = case when ${saleOrders.origin} = 'menu' then 'link' else 'qr' end)`,
        ),
      ),
    )
    .limit(20);
  let released = 0;
  for (const orphan of orphans) {
    const outcome = await deps.db.transaction(async (tx) => {
      const [sale] = await tx
        .select()
        .from(saleOrders)
        .where(eq(saleOrders.id, orphan.id))
        .for("update");
      if (
        !sale ||
        sale.reservationStatus !== "held" ||
        sale.chargeId ||
        !sale.reservationExpiresAt ||
        sale.reservationExpiresAt > now
      )
        return { kind: "none" as const };
      const [charge] = await tx
        .select()
        .from(charges)
        .where(
          and(
            eq(charges.merchantId, sale.merchantId),
            eq(charges.idempotencyKey, sale.idempotencyKey),
          ),
        )
        .limit(1);
      if (charge) {
        if (
          charge.branchId !== sale.branchId ||
          charge.amountCents !== sale.totalCents ||
          charge.collectionMethod !== (sale.origin === "menu" ? "link" : "qr")
        )
          return { kind: "none" as const };
        await tx
          .update(saleOrders)
          .set({ chargeId: charge.id, updatedAt: now })
          .where(eq(saleOrders.id, sale.id));
        return { kind: "linked" as const };
      }
      if (!sale.atomicChargeLink) return { kind: "none" as const };
      return {
        kind: (await releaseUnchargedReservation(tx, sale.id))
          ? ("released" as const)
          : ("none" as const),
      };
    });
    if (outcome.kind === "released") released += 1;
  }
  const [legacy] = await deps.db
    .select({ count: sql<number>`count(*)::int` })
    .from(saleOrders)
    .where(
      and(
        eq(saleOrders.reservationStatus, "held"),
        options.merchantId
          ? eq(saleOrders.merchantId, options.merchantId)
          : undefined,
        lte(saleOrders.reservationExpiresAt, now),
        isNull(saleOrders.chargeId),
        eq(saleOrders.atomicChargeLink, false),
      ),
    );
  if (legacy.count > 0)
    console.warn(
      JSON.stringify({
        event: "legacy_uncharged_reservations_need_review",
        count: legacy.count,
      }),
    );
  const due = await deps.db
    .select({
      merchantId: saleOrders.merchantId,
      chargeId: saleOrders.chargeId,
    })
    .from(saleOrders)
    .where(
      and(
        eq(saleOrders.reservationStatus, "held"),
        options.merchantId
          ? eq(saleOrders.merchantId, options.merchantId)
          : undefined,
        lte(saleOrders.reservationExpiresAt, now),
        isNotNull(saleOrders.chargeId),
      ),
    )
    .limit(20);

  for (const row of due) {
    if (!row.chargeId) continue;
    const result = await reviewSaleReservation(
      deps,
      row.merchantId,
      row.chargeId,
    );
    if (result.action === "released") released += 1;
  }
  return released;
}
