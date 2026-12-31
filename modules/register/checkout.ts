import { randomBytes } from "node:crypto";
import { and, eq, inArray, isNotNull, isNull, sql } from "drizzle-orm";
import type { Database } from "@/adapters/db/create-db";
import {
  branchOffers,
  branches,
  merchantPreferences,
  products,
  saleLines,
  saleOrders,
} from "@/adapters/db/schema";
import type { PeyAdapter } from "@/adapters/pey/types";
import { idempotencyKeySchema } from "@/modules/charges/schemas";
import { createCharge, getCharge } from "@/modules/charges/service";
import type { ChargeDto } from "@/modules/charges/types";
import { effectivePriceCents } from "@/modules/catalog/service";
import { normalizeMxPhone } from "@/modules/charges/phone";
import { getPublicConfig } from "@/lib/config/public-env";
import { orderPath } from "@/lib/routes";
import { RESERVATION_MS } from "./reservation";
import { menuOrderAmounts } from "@/modules/menu/order-amounts";

type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];

const STOP = Symbol("checkout-stop");

export type StaleLine = {
  productId: string;
  name: string;
  reason: "missing" | "sold_out" | "price" | "stock";
  effectivePriceCents: number | null;
  availableUnits: number | null;
};

export type CheckoutLine = {
  productId: string;
  quantity: number;
  unitPriceCents: number;
};

type CheckoutFailure = {
  ok: false;
  error:
    | "empty"
    | "invalid"
    | "stale"
    | "unavailable"
    | "paused"
    | "invalid_phone"
    | "idempotency_conflict";
  stale?: StaleLine[];
};

type Prepared =
  | { kind: "replay"; chargeId: string; accessToken: string | null }
  | { kind: "ready"; saleId: string; accessToken: string | null };

export async function checkoutRegisterSale(
  deps: { db: Database; pey: PeyAdapter; now?: () => Date },
  input: {
    merchantId: string;
    branchId: string;
    idempotencyKey: string;
    lines: CheckoutLine[];
    cartStartedAt?: string | null;
    priceCorrections?: number;
    /** `menu` exige WhatsApp, oferta pública y sucursal publicada. */
    mode?: "caja" | "menu";
    whatsapp?: string;
    customerName?: string;
    appUrl?: string;
    deliveryMethod?: "pickup" | "delivery";
    deliveryAddress?: string | null;
    expectedDeliveryFeeCents?: number;
    expectedDepositPercent?: number;
  },
): Promise<
  | {
      ok: true;
      charge: ChargeDto;
      replayed: boolean;
      accessToken: string | null;
      totalCents: number;
    }
  | CheckoutFailure
  | {
      ok: false;
      error: "idempotency_conflict" | "reference_in_use" | "merchant_not_found";
    }
> {
  if (!idempotencyKeySchema.safeParse(input.idempotencyKey).success) {
    return { ok: false, error: "invalid" };
  }
  const mode = input.mode ?? "caja";
  const whatsapp =
    mode === "menu" ? normalizeMxPhone(input.whatsapp ?? "") : null;
  if (mode === "menu" && !whatsapp) {
    return { ok: false, error: "invalid_phone" };
  }
  const customerName =
    mode === "menu" ? input.customerName?.trim() || null : null;
  if (customerName && customerName.length > 100)
    return { ok: false, error: "invalid" };
  const deliveryMethod = input.deliveryMethod ?? "pickup";
  const deliveryAddress =
    deliveryMethod === "delivery" ? (input.deliveryAddress ?? "").trim() : null;
  if (
    deliveryMethod === "delivery" &&
    (!deliveryAddress ||
      deliveryAddress.length < 2 ||
      deliveryAddress.length > 500)
  )
    return { ok: false, error: "invalid" };
  const lines = mergeLines(input.lines);
  if (!lines) return { ok: false, error: "empty" };

  const now = (deps.now ?? (() => new Date()))();
  const measure = pilotMeasure(input, now);
  let prepared: Prepared;
  try {
    prepared = await deps.db.transaction(async (tx) => {
      const existing = await lockSale(
        tx,
        input.merchantId,
        input.idempotencyKey,
      );
      if (
        existing &&
        (existing.origin !== mode ||
          existing.paymentMethod !== "codi" ||
          existing.branchId !== input.branchId)
      )
        stop({ ok: false, error: "idempotency_conflict" });
      if (existing?.reservationStatus === "released")
        stop({ ok: false, error: "stale", stale: [] });
      if (existing && mode === "menu") {
        if (existing.origin !== "menu" || existing.paymentMethod !== "codi")
          stop({ ok: false, error: "idempotency_conflict" });
        const original = await tx
          .select({
            productId: saleLines.productId,
            quantity: saleLines.quantity,
            unitPriceCents: saleLines.unitPriceCents,
          })
          .from(saleLines)
          .where(eq(saleLines.saleOrderId, existing.id));
        const sameLines =
          original.length === lines.length &&
          lines.every((line) =>
            original.some(
              (item) =>
                item.productId === line.productId &&
                item.quantity === line.quantity &&
                item.unitPriceCents === line.unitPriceCents,
            ),
          );
        if (!sameLines) stop({ ok: false, error: "idempotency_conflict" });
      }
      if (existing?.chargeId) {
        if (
          mode === "menu" &&
          (existing.customerWhatsapp !== whatsapp ||
            existing.customerName !== customerName ||
            existing.deliveryMethod !== deliveryMethod ||
            existing.deliveryAddress !== deliveryAddress ||
            existing.branchId !== input.branchId)
        ) {
          stop({ ok: false, error: "idempotency_conflict" });
        }
        return {
          kind: "replay",
          chargeId: existing.chargeId,
          accessToken: existing.publicAccessToken,
        };
      }
      if (existing) {
        if (
          mode === "menu" &&
          (existing.customerWhatsapp !== whatsapp ||
            existing.customerName !== customerName ||
            existing.deliveryMethod !== deliveryMethod ||
            existing.deliveryAddress !== deliveryAddress ||
            existing.branchId !== input.branchId)
        ) {
          stop({ ok: false, error: "idempotency_conflict" });
        }
        return {
          kind: "ready",
          saleId: existing.id,
          accessToken: existing.publicAccessToken,
        };
      }

      if (mode === "menu" && !customerName)
        stop({ ok: false, error: "invalid" });
      const [branch] = await tx
        .select({
          id: branches.id,
          menuPublishedAt: branches.menuPublishedAt,
          ordersPausedAt: branches.ordersPausedAt,
          deliveryEnabled: branches.menuDeliveryEnabled,
          codiEnabled: branches.menuCodiEnabled,
        })
        .from(branches)
        .where(
          and(
            eq(branches.id, input.branchId),
            eq(branches.merchantId, input.merchantId),
            isNull(branches.disabledAt),
            ...(mode === "menu" ? [isNotNull(branches.menuPublishedAt)] : []),
          ),
        )
        .limit(1);
      if (!branch) stop({ ok: false, error: "stale", stale: [] });
      if (mode === "menu" && branch.ordersPausedAt) {
        stop({ ok: false, error: "paused" });
      }
      if (
        mode === "menu" &&
        (!branch.codiEnabled ||
          (deliveryMethod === "delivery" && !branch.deliveryEnabled))
      )
        stop({ ok: false, error: "unavailable" });

      const priced = await priceLines(
        tx,
        input.merchantId,
        input.branchId,
        lines,
        mode,
      );
      if (!priced.ok) stop(priced);

      const tracks = priced.lines.some((line) => line.trackStock);
      const [preferences] =
        mode === "menu"
          ? await tx
              .select({
                fee: merchantPreferences.deliveryFeeCents,
                percent: merchantPreferences.suggestedDepositPercent,
              })
              .from(merchantPreferences)
              .where(eq(merchantPreferences.merchantId, input.merchantId))
              .limit(1)
          : [];
      const amounts = menuOrderAmounts({
        subtotalCents: priced.totalCents,
        deliveryFeeCents: preferences?.fee ?? 0,
        suggestedDepositPercent: preferences?.percent ?? 0,
        delivery: mode === "menu" && deliveryMethod === "delivery",
      });
      if (
        mode === "menu" &&
        ((input.expectedDeliveryFeeCents !== undefined &&
          input.expectedDeliveryFeeCents !== (preferences?.fee ?? 0)) ||
          (input.expectedDepositPercent !== undefined &&
            input.expectedDepositPercent !== (preferences?.percent ?? 0)))
      )
        stop({ ok: false, error: "stale", stale: [] });
      if (amounts.totalCents > 2147483647)
        stop({ ok: false, error: "invalid" });
      const accessToken =
        mode === "menu" ? randomBytes(16).toString("hex") : null;
      const [sale] = await tx
        .insert(saleOrders)
        .values({
          merchantId: input.merchantId,
          branchId: input.branchId,
          origin: mode,
          atomicChargeLink: true,
          totalCents: amounts.totalCents,
          deliveryMethod: mode === "menu" ? deliveryMethod : "pickup",
          deliveryAddress: mode === "menu" ? deliveryAddress : null,
          deliveryFeeCents: amounts.deliveryFeeCents,
          suggestedDepositCents: amounts.suggestedDepositCents,
          reservationStatus: tracks ? "held" : "none",
          reservationExpiresAt: tracks
            ? new Date(now.getTime() + RESERVATION_MS)
            : null,
          idempotencyKey: input.idempotencyKey,
          cartStartedAt: measure.cartStartedAt,
          priceCorrections: measure.priceCorrections,
          customerWhatsapp: whatsapp,
          customerName,
          publicAccessToken: accessToken,
        })
        .returning({ id: saleOrders.id });
      if (!sale) stop({ ok: false, error: "unavailable" });

      await tx.insert(saleLines).values(
        priced.lines.map((line, position) => ({
          saleOrderId: sale.id,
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
            updatedAt: now,
          })
          .where(
            and(
              eq(branchOffers.id, line.offerId),
              sql`${branchOffers.quantityOnHand} - ${branchOffers.quantityReserved} >= ${line.quantity}`,
            ),
          )
          .returning({ id: branchOffers.id });
        if (!reserved) {
          stop({
            ok: false,
            error: "stale",
            stale: [
              {
                productId: line.productId,
                name: line.name,
                reason: "stock",
                effectivePriceCents: line.unitPriceCents,
                availableUnits: null,
              },
            ],
          });
        }
      }

      return { kind: "ready", saleId: sale.id, accessToken };
    });
  } catch (error) {
    if (isStop(error)) return error.failure;
    throw error;
  }

  if (prepared.kind === "replay") {
    const charge = await getCharge(deps, input.merchantId, prepared.chargeId);
    if (!charge) return { ok: false, error: "unavailable" };
    return {
      ok: true,
      charge,
      replayed: true,
      accessToken: prepared.accessToken,
      totalCents: charge.amountCents,
    };
  }

  const [sale] = await deps.db
    .select({ totalCents: saleOrders.totalCents })
    .from(saleOrders)
    .where(eq(saleOrders.id, prepared.saleId))
    .limit(1);
  if (!sale) return { ok: false, error: "unavailable" };

  const menuReturn =
    mode === "menu" && prepared.accessToken
      ? orderReturnUrls(prepared.accessToken, input.appUrl)
      : null;
  const created = await createCharge(
    deps,
    input.merchantId,
    {
      amountCents: sale.totalCents,
      idempotencyKey: input.idempotencyKey,
      method: mode === "menu" ? "link" : "qr",
      concept: mode === "menu" ? null : "Venta en caja",
      linkReturn: menuReturn ?? undefined,
    },
    input.branchId,
    prepared.saleId,
  );
  if (!created.ok) {
    if (created.error === "reservation_released")
      return { ok: false, error: "stale", stale: [] };
    return { ok: false, error: created.error };
  }

  await deps.db
    .update(saleOrders)
    .set({ chargeId: created.charge.id, updatedAt: new Date() })
    .where(
      and(eq(saleOrders.id, prepared.saleId), isNull(saleOrders.chargeId)),
    );

  return {
    ok: true,
    charge: created.charge,
    replayed: created.replayed,
    accessToken: prepared.accessToken,
    totalCents: sale.totalCents,
  };
}

function orderReturnUrls(
  accessToken: string,
  appUrl = getPublicConfig().appUrl,
): { successUrl: string; backUrl: string } {
  const page = `${appUrl.replace(/\/$/, "")}${orderPath(accessToken)}`;
  return { successUrl: page, backUrl: page };
}

function pilotMeasure(
  input: { cartStartedAt?: string | null; priceCorrections?: number },
  now: Date,
): { cartStartedAt: Date | null; priceCorrections: number } {
  const raw = input.cartStartedAt ? new Date(input.cartStartedAt) : null;
  const age = raw ? now.getTime() - raw.getTime() : Number.NaN;
  const cartStartedAt =
    raw && !Number.isNaN(raw.getTime()) && age >= -60_000 && age <= 86_400_000
      ? raw
      : null;
  const corrections = input.priceCorrections;
  const priceCorrections =
    typeof corrections === "number" &&
    Number.isInteger(corrections) &&
    corrections >= 0 &&
    corrections <= 99
      ? corrections
      : 0;
  return { cartStartedAt, priceCorrections };
}

export function mergeLines(lines: CheckoutLine[]): CheckoutLine[] | null {
  const byProduct = new Map<string, CheckoutLine>();
  for (const line of lines) {
    if (
      !Number.isInteger(line.quantity) ||
      line.quantity < 1 ||
      line.quantity > 99
    ) {
      return null;
    }
    const current = byProduct.get(line.productId);
    const quantity = (current?.quantity ?? 0) + line.quantity;
    if (quantity > 99) return null;
    byProduct.set(line.productId, {
      productId: line.productId,
      quantity,
      unitPriceCents: line.unitPriceCents,
    });
  }
  if (byProduct.size === 0) return null;
  return [...byProduct.values()];
}

async function lockSale(tx: Tx, merchantId: string, idempotencyKey: string) {
  const [row] = await tx
    .select({
      id: saleOrders.id,
      chargeId: saleOrders.chargeId,
      branchId: saleOrders.branchId,
      origin: saleOrders.origin,
      paymentMethod: saleOrders.paymentMethod,
      reservationStatus: saleOrders.reservationStatus,
      customerWhatsapp: saleOrders.customerWhatsapp,
      customerName: saleOrders.customerName,
      publicAccessToken: saleOrders.publicAccessToken,
      deliveryMethod: saleOrders.deliveryMethod,
      deliveryAddress: saleOrders.deliveryAddress,
    })
    .from(saleOrders)
    .where(
      and(
        eq(saleOrders.merchantId, merchantId),
        eq(saleOrders.idempotencyKey, idempotencyKey),
      ),
    )
    .for("update")
    .limit(1);
  return row ?? null;
}

type Priced =
  | {
      ok: true;
      totalCents: number;
      lines: Array<{
        productId: string;
        offerId: string;
        name: string;
        quantity: number;
        unitPriceCents: number;
        /** Costo del producto al momento de vender; `null` si no se capturó. */
        unitCostCents: number | null;
        trackStock: boolean;
      }>;
    }
  | { ok: false; error: "stale"; stale: StaleLine[] };

export async function priceLines(
  tx: Tx,
  merchantId: string,
  branchId: string,
  lines: CheckoutLine[],
  mode: "caja" | "menu",
): Promise<Priced> {
  const ids = lines.map((line) => line.productId);
  const rows = await tx
    .select({
      offerId: branchOffers.id,
      productId: products.id,
      name: products.name,
      archivedAt: products.archivedAt,
      basePriceCents: products.basePriceCents,
      costCents: products.costCents,
      availability: branchOffers.availability,
      priceCentsOverride: branchOffers.priceCentsOverride,
      trackStock: branchOffers.trackStock,
      quantityOnHand: branchOffers.quantityOnHand,
      quantityReserved: branchOffers.quantityReserved,
      visiblePublicly: branchOffers.visiblePublicly,
    })
    .from(branchOffers)
    .innerJoin(products, eq(products.id, branchOffers.productId))
    .where(
      and(
        eq(branchOffers.merchantId, merchantId),
        eq(branchOffers.branchId, branchId),
        inArray(products.id, ids),
      ),
    );

  const byProduct = new Map(rows.map((row) => [row.productId, row]));
  const stale: StaleLine[] = [];
  const priced: Extract<Priced, { ok: true }>["lines"] = [];
  let totalCents = 0;

  for (const line of lines) {
    const row = byProduct.get(line.productId);
    if (!row || row.archivedAt || (mode === "menu" && !row.visiblePublicly)) {
      stale.push({
        productId: line.productId,
        name: row?.name ?? "Producto",
        reason: "missing",
        effectivePriceCents: null,
        availableUnits: null,
      });
      continue;
    }
    const price = effectivePriceCents(
      row.basePriceCents,
      row.priceCentsOverride,
    );
    const available = row.trackStock
      ? (row.quantityOnHand ?? 0) - row.quantityReserved
      : null;
    if (row.availability === "sold_out") {
      stale.push({
        productId: line.productId,
        name: row.name,
        reason: "sold_out",
        effectivePriceCents: price,
        availableUnits: available,
      });
      continue;
    }
    if (price !== line.unitPriceCents) {
      stale.push({
        productId: line.productId,
        name: row.name,
        reason: "price",
        effectivePriceCents: price,
        availableUnits: available,
      });
      continue;
    }
    if (available != null && available < line.quantity) {
      stale.push({
        productId: line.productId,
        name: row.name,
        reason: "stock",
        effectivePriceCents: price,
        availableUnits: available,
      });
      continue;
    }
    totalCents += price * line.quantity;
    priced.push({
      productId: line.productId,
      offerId: row.offerId,
      name: row.name,
      quantity: line.quantity,
      unitPriceCents: price,
      // El costo no participa en la comparación de `stale`: un cambio de
      // costo no invalida un carrito abierto, solo se congela el vigente.
      unitCostCents: row.costCents ?? null,
      trackStock: row.trackStock,
    });
  }

  if (stale.length > 0) return { ok: false, error: "stale", stale };
  return { ok: true, totalCents, lines: priced };
}

function stop(failure: CheckoutFailure): never {
  throw { [STOP]: true, failure };
}

function isStop(
  error: unknown,
): error is { [STOP]: true; failure: CheckoutFailure } {
  return typeof error === "object" && error !== null && STOP in error;
}
