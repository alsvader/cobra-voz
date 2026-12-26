import "server-only";
import { and, eq, isNull } from "drizzle-orm";
import type { Database } from "@/adapters/db/create-db";
import {
  charges,
  merchants,
  paymentLinks,
  saleOrders,
} from "@/adapters/db/schema";
import { recordPeyPayment } from "@/modules/payments/service";
import { advanceKitchenOrder, type FulfillmentStep } from "./kitchen";
import { isMockMenuLinkId } from "./local-payment-guard";
import { getTrackedOrder } from "./tracking";

/** Solo pedidos que ya tienen un enlace emitido por el adaptador simulado. */
export async function getLocalMockMenuOrder(db: Database, token: string) {
  if (!/^[0-9a-f]{32}$/.test(token)) return null;
  const [row] = await db
    .select({
      orderId: saleOrders.id,
      merchantId: saleOrders.merchantId,
      branchId: saleOrders.branchId,
      fulfillment: saleOrders.fulfillmentStatus,
      chargeId: charges.id,
      paymentStatus: charges.status,
      amountCents: charges.amountCents,
      linkId: paymentLinks.peyPaymentLinkId,
      expiresAt: paymentLinks.expiresAt,
    })
    .from(saleOrders)
    .innerJoin(merchants, eq(merchants.id, saleOrders.merchantId))
    .innerJoin(charges, eq(charges.id, saleOrders.chargeId))
    .innerJoin(paymentLinks, eq(paymentLinks.chargeId, charges.id))
    .where(
      and(
        eq(saleOrders.publicAccessToken, token),
        eq(saleOrders.origin, "menu"),
        isNull(merchants.disabledAt),
      ),
    )
    .limit(1);
  return row && isMockMenuLinkId(row.linkId)
    ? {
        ...row,
        canPay:
          row.paymentStatus === "waiting_payment" &&
          row.expiresAt.getTime() > Date.now(),
      }
    : null;
}

/** Usa la misma conciliación y apertura de comanda que el resto de la app. */
export async function simulateLocalMenuPayment(db: Database, token: string) {
  const row = await getLocalMockMenuOrder(db, token);
  if (!row) return false;
  if (row.paymentStatus === "paid") return true;
  if (!row.canPay) return false;
  const result = await recordPeyPayment(
    { db },
    `local-simulator-${row.linkId}`,
    {
      kind: "link",
      paymentLinkId: row.linkId,
      settles: true,
      transactionId: `local-simulator-${row.linkId}`,
      amountCents: row.amountCents,
      baseCents: row.amountCents,
      paidAt: new Date(),
      chargeId: row.chargeId,
    },
    { evidenceSource: "provider_query" },
  );
  return result.outcome === "paid";
}

export async function simulateLocalMenuStep(
  db: Database,
  token: string,
  step: FulfillmentStep,
) {
  const row = await getLocalMockMenuOrder(db, token);
  if (!row || row.paymentStatus !== "paid") return false;
  if ((await getTrackedOrder(db, token))?.catalogKind !== "menu") return false;
  const next = {
    confirmed: "preparing",
    preparing: "ready",
    ready: "delivered",
  } as const;
  if (
    !(row.fulfillment in next) ||
    next[row.fulfillment as keyof typeof next] !== step
  )
    return false;
  return (
    await advanceKitchenOrder(db, {
      merchantId: row.merchantId,
      branchId: row.branchId,
      orderId: row.orderId,
      step,
    })
  ).ok;
}
