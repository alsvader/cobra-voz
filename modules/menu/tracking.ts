import { and, asc, eq, isNull } from "drizzle-orm";
import type { Database } from "@/adapters/db/create-db";
import {
  branches,
  charges,
  merchantPreferences,
  merchants,
  paymentLinks,
  payments,
  saleLines,
  saleOrders,
} from "@/adapters/db/schema";
import type { ChargeStatus } from "@/modules/charges/types";
import { chargeReference } from "@/modules/charges/reference";
import type { CatalogKind } from "./labels";

const TOKEN = /^[0-9a-f]{32}$/;

export type TrackedOrder = {
  accessToken: string;
  reference: string | null;
  merchantName: string;
  catalogKind: CatalogKind;
  branchName: string;
  address: string | null;
  lines: Array<{
    name: string;
    quantity: number;
    unitPriceCents: number;
    lineTotalCents: number;
  }>;
  totalCents: number;
  receivedCents: number | null;
  paymentStatus: ChargeStatus | "missing";
  paymentUrl: string | null;
  fulfillment: (typeof saleOrders.$inferSelect)["fulfillmentStatus"];
  /** Número de la sucursal, o el del negocio. No es el del cliente. */
  businessWhatsapp: string | null;
};

/** Lo que el cliente puede ver con su enlace. Sin teléfono ni datos bancarios. */
export async function getTrackedOrder(
  db: Database,
  accessToken: string,
): Promise<TrackedOrder | null> {
  if (!TOKEN.test(accessToken)) return null;
  const [order] = await db
    .select({
      id: saleOrders.id,
      totalCents: saleOrders.totalCents,
      fulfillment: saleOrders.fulfillmentStatus,
      chargeId: saleOrders.chargeId,
      merchantName: merchants.name,
      catalogKind: merchantPreferences.publicCatalogKind,
      merchantWhatsapp: merchants.whatsappPhone,
      branchName: branches.name,
      address: branches.address,
      branchWhatsapp: branches.whatsappPhone,
      chargeStatus: charges.status,
      paymentUrl: paymentLinks.url,
      paidPaymentId: charges.paidPaymentId,
    })
    .from(saleOrders)
    .innerJoin(merchants, eq(merchants.id, saleOrders.merchantId))
    .innerJoin(branches, eq(branches.id, saleOrders.branchId))
    .leftJoin(
      merchantPreferences,
      eq(merchantPreferences.merchantId, merchants.id),
    )
    .leftJoin(charges, eq(charges.id, saleOrders.chargeId))
    .leftJoin(paymentLinks, eq(paymentLinks.chargeId, charges.id))
    .where(
      and(
        eq(saleOrders.publicAccessToken, accessToken),
        eq(saleOrders.origin, "menu"),
        isNull(merchants.disabledAt),
      ),
    )
    .limit(1);
  if (!order) return null;

  const lines = await db
    .select({
      name: saleLines.nameSnapshot,
      quantity: saleLines.quantity,
      unitPriceCents: saleLines.unitPriceCents,
      lineTotalCents: saleLines.lineTotalCents,
    })
    .from(saleLines)
    .where(eq(saleLines.saleOrderId, order.id))
    .orderBy(asc(saleLines.position));

  let receivedCents: number | null = null;
  if (order.paidPaymentId) {
    const [payment] = await db
      .select({
        amountCents: payments.amountCents,
        status: payments.reconciliationStatus,
      })
      .from(payments)
      .where(eq(payments.id, order.paidPaymentId))
      .limit(1);
    if (payment?.status === "reconciled") receivedCents = payment.amountCents;
  }

  const paymentStatus = order.chargeStatus ?? "missing";
  return {
    accessToken,
    reference: order.chargeId ? chargeReference(order.chargeId) : null,
    merchantName: order.merchantName,
    catalogKind: order.catalogKind === "catalog" ? "catalog" : "menu",
    branchName: order.branchName,
    address: order.address,
    lines,
    totalCents: order.totalCents,
    receivedCents,
    paymentStatus,
    paymentUrl:
      paymentStatus === "waiting_payment" ? (order.paymentUrl ?? null) : null,
    fulfillment: order.fulfillment,
    businessWhatsapp: order.branchWhatsapp ?? order.merchantWhatsapp,
  };
}
