import { and, desc, eq, gte, lt, lte, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import type { Database } from "@/adapters/db/create-db";
import {
  branches,
  charges,
  codiNotifications,
  codiQrs,
  merchants,
  menuManualPayments,
  paymentLinks,
  payments,
  saleLines,
  saleOrders,
} from "@/adapters/db/schema";
import { chargeReference } from "@/modules/charges/reference";
import { chargeIdSchema } from "@/modules/charges/schemas";
import { loadSettledCharge } from "@/modules/charges/service";
import type { ChargeStatus } from "@/modules/charges/types";
import {
  businessDayRange,
  businessMonthRange,
  businessWeekRange,
  resolveTimeZone,
} from "./business-day";
import { monthsBackForCut, type MonthCut, type MovementPeriod } from "./filter";
import {
  formatOccurred,
  movementExplanation,
  payerNotesForDetail,
} from "./presentation";
import type {
  DailySummary,
  MovementDetail,
  MovementPage,
  SaleBreakdown,
} from "./types";

const PAGE_LIMIT = 20;
const RECENT_LIMIT = 5;
/** Ventas muestra diez filas y cambia de página; no alarga la lista. */
export const SALES_PAGE_SIZE = 10;
/** Los abonos manuales se paginan igual: sin cola invisible. */
export const MANUAL_PAYMENTS_PAGE_SIZE = 50;

type SalesDeps = { db: Database; now?: () => Date };

export type ListMovementsResult =
  ({ ok: true } & MovementPage) | { ok: false; error: "invalid_cursor" };

function asInt(value: unknown): number {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(parsed) || parsed < 0) return 0;
  return parsed;
}

function encodeCursor(occurredAt: Date, id: string): string {
  return Buffer.from(`${occurredAt.toISOString()}|${id}`, "utf8").toString(
    "base64url",
  );
}

function decodeCursor(raw: string): { occurredAt: Date; id: string } | null {
  try {
    const text = Buffer.from(raw, "base64url").toString("utf8");
    const separator = text.lastIndexOf("|");
    if (separator <= 0) return null;
    const occurredAt = new Date(text.slice(0, separator));
    const id = text.slice(separator + 1);
    if (Number.isNaN(occurredAt.getTime())) return null;
    if (!chargeIdSchema.safeParse(id).success) return null;
    return { occurredAt, id };
  } catch {
    return null;
  }
}

export async function getMerchantTimeZone(
  deps: SalesDeps,
  merchantId: string,
): Promise<string> {
  return timeZoneOf(deps.db, merchantId);
}

async function timeZoneOf(db: Database, merchantId: string): Promise<string> {
  const [row] = await db
    .select({ timezone: merchants.timezone })
    .from(merchants)
    .where(eq(merchants.id, merchantId))
    .limit(1);
  return resolveTimeZone(row?.timezone);
}

/** Pasa a `expired` los cobros en espera cuyo QR ya venció, antes de listarlos. */
async function expireDue(db: Database, merchantId: string, now: Date) {
  await db
    .update(charges)
    .set({ status: "expired", updatedAt: now })
    .where(
      and(
        eq(charges.merchantId, merchantId),
        eq(charges.status, "waiting_payment"),
        lte(charges.expiresAt, now),
      ),
    );
}

/**
 * Total y número de pagos conciliados cuyo `paid_at` cae en el día comercial
 * del comercio. Cuenta el QR, la notificación, el enlace y el QR de
 * mostrador. Suma el dinero recibido, no el importe capturado. Un incidente,
 * un pendiente o un vencido no entra.
 */
export async function getDailySummary(
  deps: SalesDeps,
  merchantId: string,
  branchId?: string,
): Promise<DailySummary> {
  const now = (deps.now ?? (() => new Date()))();
  const zone = await timeZoneOf(deps.db, merchantId);
  const day = businessDayRange(zone, now);

  const [row] = await deps.db
    .select({
      totalCents: sql<number>`coalesce(sum(${payments.amountCents}), 0)::int`,
      count: sql<number>`count(${payments.id})::int`,
    })
    .from(payments)
    .leftJoin(codiQrs, eq(codiQrs.id, payments.codiQrId))
    .leftJoin(
      codiNotifications,
      eq(codiNotifications.id, payments.codiNotificationId),
    )
    .leftJoin(paymentLinks, eq(paymentLinks.id, payments.paymentLinkId))
    .innerJoin(
      charges,
      sql`${charges.id} = coalesce(${codiQrs.chargeId}, ${codiNotifications.chargeId}, ${paymentLinks.chargeId}, ${payments.chargeId})`,
    )
    .where(
      and(
        eq(charges.merchantId, merchantId),
        branchId ? eq(charges.branchId, branchId) : undefined,
        eq(payments.reconciliationStatus, "reconciled"),
        gte(payments.paidAt, day.start),
        lt(payments.paidAt, day.end),
      ),
    );

  const [manual] = await deps.db
    .select({
      totalCents: sql<number>`coalesce(sum(${menuManualPayments.amountCents}), 0)::int`,
      count: sql<number>`count(*)::int`,
    })
    .from(menuManualPayments)
    .innerJoin(saleOrders, eq(saleOrders.id, menuManualPayments.saleOrderId))
    .where(
      and(
        eq(saleOrders.merchantId, merchantId),
        branchId ? eq(saleOrders.branchId, branchId) : undefined,
        gte(menuManualPayments.createdAt, day.start),
        lt(menuManualPayments.createdAt, day.end),
      ),
    );
  return {
    totalCents: asInt(row?.totalCents) + asInt(manual?.totalCents),
    count: asInt(row?.count) + asInt(manual?.count),
  };
}

export async function listRecentManualPayments(
  deps: SalesDeps,
  merchantId: string,
  branchId?: string,
  page = 1,
  period: MovementPeriod = "todos",
  cut: MonthCut = "actual",
) {
  const zone = await timeZoneOf(deps.db, merchantId);
  const range = periodRange(
    zone,
    (deps.now ?? (() => new Date()))(),
    period,
    cut,
  );
  const safePage =
    Number.isSafeInteger(page) && page > 0 ? Math.min(page, 1_000_000) : 1;
  const filter = and(
    eq(saleOrders.merchantId, merchantId),
    branchId ? eq(saleOrders.branchId, branchId) : undefined,
    range ? gte(menuManualPayments.createdAt, range.start) : undefined,
    range ? lt(menuManualPayments.createdAt, range.end) : undefined,
  );
  const rows = await deps.db
    .select({
      id: menuManualPayments.id,
      orderId: saleOrders.id,
      method: menuManualPayments.method,
      amountCents: menuManualPayments.amountCents,
      createdAt: menuManualPayments.createdAt,
      origin: saleOrders.origin,
      branchName: branches.name,
      tenderedCents: menuManualPayments.tenderedCents,
      changeCents: menuManualPayments.changeCents,
      recordedBy: menuManualPayments.recordedBy,
      lines: sql<
        Array<{ name: string; quantity: number; totalCents: number }>
      >`coalesce((select json_agg(json_build_object('name', sl.name_snapshot, 'quantity', sl.quantity, 'totalCents', sl.line_total_cents) order by sl.position) from sale_lines sl where sl.sale_order_id = ${saleOrders.id}), '[]'::json)`,
    })
    .from(menuManualPayments)
    .innerJoin(saleOrders, eq(saleOrders.id, menuManualPayments.saleOrderId))
    .innerJoin(branches, eq(branches.id, saleOrders.branchId))
    .where(filter)
    .orderBy(desc(menuManualPayments.createdAt), desc(menuManualPayments.id))
    .limit(MANUAL_PAYMENTS_PAGE_SIZE + 1)
    .offset((safePage - 1) * MANUAL_PAYMENTS_PAGE_SIZE);
  const [counted] = await deps.db
    .select({ total: sql<number>`count(*)::int` })
    .from(menuManualPayments)
    .innerJoin(saleOrders, eq(saleOrders.id, menuManualPayments.saleOrderId))
    .where(filter);
  const [cash] = await deps.db
    .select({
      total: sql<number>`coalesce(sum(${menuManualPayments.amountCents}), 0)::bigint`,
    })
    .from(menuManualPayments)
    .innerJoin(saleOrders, eq(saleOrders.id, menuManualPayments.saleOrderId))
    .where(and(filter, eq(menuManualPayments.method, "cash")));
  return {
    cashTotalCents: asInt(cash?.total),
    payments: rows.slice(0, MANUAL_PAYMENTS_PAGE_SIZE),
    page: safePage,
    hasNext: rows.length > MANUAL_PAYMENTS_PAGE_SIZE,
    total: asInt(counted?.total),
  };
}

function periodRange(
  zone: string,
  now: Date,
  period: MovementPeriod,
  cut: MonthCut,
): { start: Date; end: Date } | null {
  if (period === "hoy") return businessDayRange(zone, now);
  if (period === "semana") return businessWeekRange(zone, now);
  if (period === "mes")
    return businessMonthRange(zone, now, monthsBackForCut(cut));
  return null;
}

/**
 * Historial newest-first. Incluye pendientes e incidencias, pero el orden de
 * un pago conciliado usa `paid_at` (un pago tardío no se queda en el día del
 * QR). Con `page`, Ventas recibe diez filas y el total. Sin `page`, el cursor
 * sigue sirviendo a Inicio.
 */
export async function listMovements(
  deps: SalesDeps,
  merchantId: string,
  options: {
    limit?: number;
    cursor?: string | null;
    status?: ChargeStatus | null;
    period?: MovementPeriod;
    cut?: MonthCut;
    page?: number;
    branchId?: string;
  } = {},
): Promise<ListMovementsResult> {
  const now = (deps.now ?? (() => new Date()))();
  const zone = await timeZoneOf(deps.db, merchantId);
  await expireDue(deps.db, merchantId, now);

  const paged = options.page != null;
  const cursor = !paged && options.cursor ? decodeCursor(options.cursor) : null;
  if (!paged && options.cursor && !cursor) {
    return { ok: false, error: "invalid_cursor" };
  }

  const range = periodRange(
    zone,
    now,
    options.period ?? "todos",
    options.cut ?? "actual",
  );
  const reconciled = alias(payments, "reconciled_payment");
  const sortAt = () =>
    sql`coalesce(${reconciled.paidAt}, ${charges.createdAt})`;
  const filters = and(
    eq(charges.merchantId, merchantId),
    options.branchId ? eq(charges.branchId, options.branchId) : undefined,
    options.status ? eq(charges.status, options.status) : undefined,
    range
      ? sql`${sortAt()} >= ${range.start.toISOString()}::timestamptz and ${sortAt()} < ${range.end.toISOString()}::timestamptz`
      : undefined,
    cursor
      ? sql`(
          ${sortAt()} < ${cursor.occurredAt.toISOString()}::timestamptz
          or (
            ${sortAt()} = ${cursor.occurredAt.toISOString()}::timestamptz
            and ${charges.id} < ${cursor.id}::uuid
          )
        )`
      : undefined,
  );
  const reconciledJoin = and(
    eq(reconciled.id, charges.paidPaymentId),
    eq(reconciled.reconciliationStatus, "reconciled"),
  );

  let offset = 0;
  let limit = Math.min(Math.max(options.limit ?? PAGE_LIMIT, 1), PAGE_LIMIT);
  let pageNumber: number | undefined;
  let total: number | undefined;
  if (paged) {
    const [counted] = await deps.db
      .select({ total: sql<number>`count(*)::int` })
      .from(charges)
      .leftJoin(reconciled, reconciledJoin)
      .where(filters);
    total = asInt(counted?.total);
    const pageCount = Math.max(1, Math.ceil(total / SALES_PAGE_SIZE));
    pageNumber = Math.min(Math.max(options.page ?? 1, 1), pageCount);
    offset = (pageNumber - 1) * SALES_PAGE_SIZE;
    limit = SALES_PAGE_SIZE;
  }

  const rows = await deps.db
    .select({
      id: charges.id,
      status: charges.status,
      amountCents: charges.amountCents,
      collectionMethod: charges.collectionMethod,
      receivedCents: reconciled.amountCents,
      origin: saleOrders.origin,
      createdAt: charges.createdAt,
      paidAt: reconciled.paidAt,
    })
    .from(charges)
    .leftJoin(reconciled, reconciledJoin)
    .leftJoin(saleOrders, eq(saleOrders.chargeId, charges.id))
    .where(filters)
    .orderBy(sql`${sortAt()} desc`, sql`${charges.id} desc`)
    .limit(paged ? limit : limit + 1)
    .offset(offset);

  const visible = paged ? rows : rows.slice(0, limit);
  const hasMore = !paged && rows.length > limit;
  const movements = visible.map((row) => {
    const occurredAt = row.paidAt ?? row.createdAt;
    return {
      id: row.id,
      reference: chargeReference(row.id),
      status: row.status,
      amountCents: row.amountCents,
      receivedCents: row.receivedCents,
      channelLabel:
        (
          {
            qr: "QR",
            pn: "Notificación",
            link: "Enlace",
            counter: "Mostrador",
          } as Record<string, string>
        )[row.collectionMethod] ?? null,
      originLabel:
        row.origin === "caja" || row.origin === "comanda_caja"
          ? "Caja"
          : row.origin === "menu"
            ? "Menú"
            : null,
      methodLabel:
        row.collectionMethod === "counter" ? "QR de mostrador" : null,
      occurredAt: occurredAt.toISOString(),
      occurredLabel: formatOccurred(occurredAt, zone),
    };
  });
  const last = visible.at(-1);
  const nextCursor =
    hasMore && last
      ? encodeCursor(last.paidAt ?? last.createdAt, last.id)
      : null;

  return {
    ok: true,
    movements,
    nextCursor,
    page: pageNumber,
    pageSize: paged ? SALES_PAGE_SIZE : undefined,
    total,
  };
}

/** Los cinco movimientos más recientes de Inicio. */
export async function listRecentMovements(
  deps: SalesDeps,
  merchantId: string,
  branchId?: string,
): Promise<MovementPage> {
  const page = await listMovements(deps, merchantId, {
    limit: RECENT_LIMIT,
    branchId,
  });
  if (!page.ok) return { movements: [], nextCursor: null };
  return { movements: page.movements, nextCursor: page.nextCursor };
}

/** A03. Un cobro de otro comercio es indistinguible de uno que no existe. */
export async function getMovementDetail(
  deps: SalesDeps,
  merchantId: string,
  chargeId: string,
): Promise<MovementDetail | null> {
  const settled = await loadSettledCharge(deps, merchantId, chargeId);
  if (!settled) return null;

  const zone = await timeZoneOf(deps.db, merchantId);
  const [payment] = await deps.db
    .select({
      amountCents: payments.amountCents,
      paidAt: payments.paidAt,
      recordedAt: payments.recordedAt,
      reconciliationStatus: payments.reconciliationStatus,
      collectionMethod: charges.collectionMethod,
      merchantConcept: charges.concept,
      merchantNumRef: charges.requestedNumRef,
      paidPaymentId: charges.paidPaymentId,
      paidConcept: payments.concept,
      paidNumRef: payments.numRef,
    })
    .from(charges)
    .leftJoin(payments, eq(payments.id, charges.paidPaymentId))
    .where(and(eq(charges.id, chargeId), eq(charges.merchantId, merchantId)))
    .limit(1);

  const reconciled = payment?.reconciliationStatus === "reconciled";
  const echoed = payment?.paidPaymentId
    ? {
        concept: payment.paidConcept ?? null,
        numRef: payment.paidNumRef ?? null,
      }
    : await latestPaymentNotes(deps.db, chargeId);
  const notes = payerNotesForDetail({
    merchantConcept: payment?.merchantConcept ?? null,
    merchantNumRef: payment?.merchantNumRef ?? null,
    payment: echoed,
  });
  return {
    id: settled.charge.id,
    reference: settled.charge.reference,
    status: settled.charge.status,
    requestedCents: settled.charge.amountCents,
    receivedCents: reconciled ? (payment?.amountCents ?? null) : null,
    createdLabel: formatOccurred(new Date(settled.charge.createdAt), zone),
    paidLabel:
      reconciled && payment?.paidAt
        ? formatOccurred(payment.paidAt, zone)
        : null,
    recordedLabel:
      reconciled && payment?.recordedAt
        ? formatOccurred(payment.recordedAt, zone)
        : null,
    channelLabel:
      ({ qr: "QR", pn: "Notificación", link: "Enlace", counter: "Mostrador" } as Record<string, string>)[payment?.collectionMethod ?? ""] ?? null,
    methodLabel:
      payment?.collectionMethod === "counter" ? "QR de mostrador" : "CoDi",
    explanation: movementExplanation(settled.charge.status),
    concept: notes.concept,
    numRef: notes.numRef,
    sale: await saleBreakdown(deps.db, merchantId, chargeId),
  };
}

async function saleBreakdown(
  db: Database,
  merchantId: string,
  chargeId: string,
): Promise<SaleBreakdown | null> {
  const [order] = await db
    .select({
      id: saleOrders.id,
      totalCents: saleOrders.totalCents,
      origin: saleOrders.origin,
      branchName: branches.name,
      cartStartedAt: saleOrders.cartStartedAt,
      priceCorrections: saleOrders.priceCorrections,
      chargeCreatedAt: charges.createdAt,
      qrCreatedAt: codiQrs.createdAt,
    })
    .from(saleOrders)
    .innerJoin(branches, eq(branches.id, saleOrders.branchId))
    .innerJoin(charges, eq(charges.id, saleOrders.chargeId))
    .leftJoin(codiQrs, eq(codiQrs.chargeId, charges.id))
    .where(
      and(
        eq(saleOrders.chargeId, chargeId),
        eq(saleOrders.merchantId, merchantId),
      ),
    )
    .limit(1);
  if (!order || (order.origin !== "caja" && order.origin !== "menu")) {
    return null;
  }
  const lines = await db
    .select({
      name: saleLines.nameSnapshot,
      quantity: saleLines.quantity,
      unitPriceCents: saleLines.unitPriceCents,
      lineTotalCents: saleLines.lineTotalCents,
    })
    .from(saleLines)
    .where(eq(saleLines.saleOrderId, order.id))
    .orderBy(saleLines.position);
  return {
    originLabel: order.origin === "menu" ? "Menú" : "Caja",
    branchName: order.branchName,
    totalCents: order.totalCents,
    lines,
    priceCorrections: order.priceCorrections,
    qrWaitLabel: waitUntilQr(
      order.cartStartedAt,
      order.qrCreatedAt ?? order.chargeCreatedAt,
    ),
  };
}

function waitUntilQr(started: Date | null, qrAt: Date | null): string | null {
  if (!started || !qrAt) return null;
  const seconds = Math.max(
    0,
    Math.round((qrAt.getTime() - started.getTime()) / 1000),
  );
  if (seconds < 60) return `${seconds} s`;
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return rest === 0 ? `${minutes} min` : `${minutes} min ${rest} s`;
}

/** Pago del cobro que no cerró la venta: una incidencia o un aviso tardío. */
async function latestPaymentNotes(
  db: Database,
  chargeId: string,
): Promise<{ concept: string | null; numRef: number | null } | null> {
  const [row] = await db
    .select({ concept: payments.concept, numRef: payments.numRef })
    .from(payments)
    .leftJoin(codiQrs, eq(codiQrs.id, payments.codiQrId))
    .leftJoin(
      codiNotifications,
      eq(codiNotifications.id, payments.codiNotificationId),
    )
    .leftJoin(paymentLinks, eq(paymentLinks.id, payments.paymentLinkId))
    .where(
      or(
        eq(payments.chargeId, chargeId),
        eq(codiQrs.chargeId, chargeId),
        eq(codiNotifications.chargeId, chargeId),
        eq(paymentLinks.chargeId, chargeId),
      ),
    )
    .orderBy(desc(payments.paidAt), desc(payments.id))
    .limit(1);
  return row ?? null;
}
