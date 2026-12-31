import { and, asc, eq, inArray, isNotNull, isNull, sql } from "drizzle-orm";
import type { Database } from "@/adapters/db/create-db";
import {
  branches,
  charges,
  merchantPreferences,
  merchants,
  menuManualPayments,
  paymentLinks,
  payments,
  products,
  saleLines,
  saleOrders,
} from "@/adapters/db/schema";
import type { ChargeStatus } from "@/modules/charges/types";
import { chargeReference } from "@/modules/charges/reference";
import type { CatalogKind } from "./labels";
import { publicMenuPath } from "@/lib/routes";
import { releaseDueManualReservations } from "@/modules/register/reservation";

const TOKEN = /^[0-9a-f]{32}$/;

export type TrackedOrder = {
  accessToken: string;
  publicCode?: string;
  createdAt: string;
  reference: string | null;
  merchantName: string;
  logoUrl?: string | null;
  bannerUrl?: string | null;
  catalogKind: CatalogKind;
  branchName: string;
  /** Sucursales con menú publicado a las que se puede navegar desde seguimiento. */
  menuBranches?: Array<{ id: string; name: string }>;
  address: string | null;
  lines: Array<{
    name: string;
    quantity: number;
    unitPriceCents: number;
    lineTotalCents: number;
    /** Ruta pública existente; el endpoint comprueba publicación y acceso. */
    photoUrl: string | null;
  }>;
  totalCents: number;
  paymentMethod?: "codi" | "cash" | "transfer" | "pending";
  transferInstructions?: string | null;
  reservationExpiresAt?: string | null;
  reservationStatus?: string;
  deliveryMethod?: "pickup" | "delivery";
  deliveryAddress?: string | null;
  deliveryFeeCents?: number;
  cancelledAt?: string | null;
  suggestedDepositCents?: number;
  receivedCents: number | null;
  paymentStatus: ChargeStatus | "missing";
  paymentUrl: string | null;
  fulfillment: (typeof saleOrders.$inferSelect)["fulfillmentStatus"];
  /** Número de la sucursal, o el del negocio. No es el del cliente. */
  businessWhatsapp: string | null;
  /** Enlace público del menú de la sucursal donde se hizo el pedido. */
  menuPath: string;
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
      origin: saleOrders.origin,
      createdAt: saleOrders.createdAt,
      merchantId: saleOrders.merchantId,
      totalCents: saleOrders.totalCents,
      paymentMethod: saleOrders.paymentMethod,
      transferInstructions: saleOrders.transferInstructions,
      deliveryMethod: saleOrders.deliveryMethod,
      deliveryAddress: saleOrders.deliveryAddress,
      deliveryFeeCents: saleOrders.deliveryFeeCents,
      cancelledAt: saleOrders.cancelledAt,
      suggestedDepositCents: saleOrders.suggestedDepositCents,
      fulfillment: saleOrders.fulfillmentStatus,
      reservationStatus: saleOrders.reservationStatus,
      reservationExpiresAt: saleOrders.reservationExpiresAt,
      chargeId: saleOrders.chargeId,
      merchantName: merchants.name,
      logoKey: merchants.menuLogoKey,
      bannerKey: merchants.menuBannerKey,
      publicCode: merchants.publicCode,
      publicSlug: merchants.publicSlug,
      branchId: saleOrders.branchId,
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
        inArray(saleOrders.origin, ["menu", "comanda_caja"]),
        isNull(merchants.disabledAt),
      ),
    )
    .limit(1);
  if (!order) return null;
  if (
    order.paymentMethod !== "codi" &&
    order.reservationStatus === "held" &&
    order.reservationExpiresAt &&
    order.reservationExpiresAt <= new Date()
  ) {
    await releaseDueManualReservations(db, order.merchantId);
    const [current] = await db
      .select({ reservationStatus: saleOrders.reservationStatus })
      .from(saleOrders)
      .where(eq(saleOrders.id, order.id));
    if (current) order.reservationStatus = current.reservationStatus;
  }

  const lines = await db
    .select({
      productId: saleLines.productId,
      name: saleLines.nameSnapshot,
      quantity: saleLines.quantity,
      unitPriceCents: saleLines.unitPriceCents,
      lineTotalCents: saleLines.lineTotalCents,
      hasPhoto: isNotNull(products.photoObjectKey),
    })
    .from(saleLines)
    .leftJoin(
      products,
      and(
        eq(products.id, saleLines.productId),
        eq(products.merchantId, order.merchantId),
      ),
    )
    .where(eq(saleLines.saleOrderId, order.id))
    .orderBy(asc(saleLines.position));

  const menuBranches = await db
    .select({ id: branches.id, name: branches.name })
    .from(branches)
    .where(
      and(
        eq(branches.merchantId, order.merchantId),
        isNull(branches.disabledAt),
        isNotNull(branches.menuPublishedAt),
      ),
    )
    .orderBy(asc(branches.name), asc(branches.id));

  let receivedCents: number | null = null;
  if (order.paymentMethod !== "codi") {
    const [manual] = await db
      .select({
        amount: sql<number>`coalesce(sum(${menuManualPayments.amountCents}), 0)::int`,
      })
      .from(menuManualPayments)
      .where(eq(menuManualPayments.saleOrderId, order.id));
    receivedCents = manual?.amount ?? 0;
  }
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

  const paymentStatus =
    order.paymentMethod !== "codi" &&
    order.reservationStatus === "released" &&
    order.fulfillment === "pending" &&
    (receivedCents ?? 0) > 0
      ? "incident"
      : order.paymentMethod !== "codi" && receivedCents === order.totalCents
        ? "paid"
        : (order.chargeStatus ?? "missing");
  return {
    accessToken,
    publicCode: order.publicCode,
    createdAt: order.createdAt.toISOString(),
    reference: chargeReference(order.chargeId ?? order.id),
    merchantName: order.merchantName,
    logoUrl: order.logoKey ? `/api/pedido/${accessToken}/marca/logo` : null,
    bannerUrl: order.bannerKey
      ? `/api/pedido/${accessToken}/marca/banner`
      : null,
    catalogKind: order.catalogKind === "catalog" ? "catalog" : "menu",
    branchName: order.branchName,
    menuBranches,
    address: order.address,
    lines: lines.map(({ productId, hasPhoto, ...line }) => ({
      ...line,
      photoUrl:
        hasPhoto && order.origin === "menu"
          ? `/api/m/${order.publicCode}/foto/${productId}`
          : null,
    })),
    totalCents: order.totalCents,
    paymentMethod: order.paymentMethod as
      "codi" | "cash" | "transfer" | "pending",
    transferInstructions: order.transferInstructions,
    reservationExpiresAt: order.reservationExpiresAt?.toISOString() ?? null,
    reservationStatus: order.reservationStatus,
    deliveryMethod: order.deliveryMethod as "pickup" | "delivery",
    deliveryAddress: order.deliveryAddress,
    deliveryFeeCents: order.deliveryFeeCents,
    cancelledAt: order.cancelledAt?.toISOString() ?? null,
    suggestedDepositCents: order.suggestedDepositCents,
    receivedCents,
    paymentStatus,
    paymentUrl:
      paymentStatus === "waiting_payment" && !order.cancelledAt
        ? (order.paymentUrl ?? null)
        : null,
    fulfillment: order.fulfillment,
    businessWhatsapp: order.branchWhatsapp ?? order.merchantWhatsapp,
    menuPath: publicMenuPath(order.publicSlug, order.branchId),
  };
}
