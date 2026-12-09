import { and, eq, lte } from "drizzle-orm";
import type { Database } from "@/adapters/db/create-db";
import { saleOrders } from "@/adapters/db/schema";
import type { PeyAdapter } from "@/adapters/pey/types";
import { closeCharge, loadSettledCharge } from "@/modules/charges/service";
import { reconcileCharge } from "@/modules/payments/reconcile";
import { releaseHeldReservation } from "./reservation";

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
export async function reviewDueReservations(deps: Deps): Promise<number> {
  const now = (deps.now ?? (() => new Date()))();
  const due = await deps.db
    .select({
      merchantId: saleOrders.merchantId,
      chargeId: saleOrders.chargeId,
    })
    .from(saleOrders)
    .where(
      and(
        eq(saleOrders.reservationStatus, "held"),
        lte(saleOrders.reservationExpiresAt, now),
      ),
    )
    .limit(20);

  let released = 0;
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
