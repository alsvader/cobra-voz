import { and, asc, eq, isNotNull, isNull } from "drizzle-orm";
import type { Database } from "@/adapters/db/create-db";
import {
  branches,
  charges,
  merchantPreferences,
  merchants,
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

const TOKEN = /^[0-9a-f]{32}$/;

export type TrackedOrder = {
  accessToken: string;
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
      createdAt: saleOrders.createdAt,
      merchantId: saleOrders.merchantId,
      totalCents: saleOrders.totalCents,
      fulfillment: saleOrders.fulfillmentStatus,
      chargeId: saleOrders.chargeId,
      merchantName: merchants.name,
      logoKey: merchants.menuLogoKey,
      bannerKey: merchants.menuBannerKey,
      publicCode: merchants.publicCode,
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
        eq(saleOrders.origin, "menu"),
        isNull(merchants.disabledAt),
      ),
    )
    .limit(1);
  if (!order) return null;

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
    createdAt: order.createdAt.toISOString(),
    reference: order.chargeId ? chargeReference(order.chargeId) : null,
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
      photoUrl: hasPhoto
        ? `/api/m/${order.publicCode}/foto/${productId}`
        : null,
    })),
    totalCents: order.totalCents,
    receivedCents,
    paymentStatus,
    paymentUrl:
      paymentStatus === "waiting_payment" ? (order.paymentUrl ?? null) : null,
    fulfillment: order.fulfillment,
    businessWhatsapp: order.branchWhatsapp ?? order.merchantWhatsapp,
    menuPath: publicMenuPath(order.publicCode, order.branchId),
  };
}
