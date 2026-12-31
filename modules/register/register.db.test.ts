import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { eq, inArray } from "drizzle-orm";
import { createRealPeyAdapter } from "@/adapters/pey/real";
import { createMockPeyAdapter } from "@/adapters/pey/mock";
import {
  branchOffers,
  branches,
  charges,
  codiQrs,
  paymentIncidents,
  paymentEvents,
  paymentLinks,
  payments,
  productCategories,
  products,
  saleLines,
  menuManualPayments,
  saleOrders,
  merchants,
} from "@/adapters/db/schema";
import {
  createTestDb,
  insertMerchant,
  insertAuthUser,
  withRollback,
} from "@/adapters/db/testing";
import {
  assignProductToBranch,
  createProduct,
  updateBranchOffer,
  updateProduct,
} from "@/modules/catalog/service";
import { recordPeyPayment } from "@/modules/payments/service";
import type { PeyPaymentNotice } from "@/modules/payments/schema";
import {
  getMovementDetail,
  getDailySummary,
  listRecentManualPayments,
} from "@/modules/sales/service";
import { checkoutRegisterSale } from "./checkout";
import { checkoutCash } from "./cash";
import { reviewDueReservations, reviewSaleReservation } from "./review";

const { db, close } = createTestDb();
afterAll(close);

const key = () => randomUUID();

async function offerPair(
  tx: Parameters<Parameters<typeof withRollback>[1]>[0],
  prices: [number, number] = [2000, 1000],
) {
  const merchant = await insertMerchant(tx);
  const [branch] = await tx
    .select({ id: branches.id })
    .from(branches)
    .where(eq(branches.merchantId, merchant.id));
  const branchId = branch.id;
  const first = await createProduct(tx as never, merchant.id, {
    name: "Taco",
    category: "Tacos",
    description: null,
    basePriceCents: prices[0],
    kind: "item",
  });
  const second = await createProduct(tx as never, merchant.id, {
    name: "Agua",
    category: "Bebidas",
    description: null,
    basePriceCents: prices[1],
    kind: "item",
  });
  if (!first.ok || !second.ok) throw new Error("producto");
  await assignProductToBranch(
    tx as never,
    merchant.id,
    first.productId,
    branchId,
  );
  await assignProductToBranch(
    tx as never,
    merchant.id,
    second.productId,
    branchId,
  );
  return {
    merchant,
    branchId,
    tacoId: first.productId,
    aguaId: second.productId,
  };
}

function linesOf(
  tacoId: string,
  aguaId: string,
  prices: [number, number] = [2000, 1000],
) {
  return [
    { productId: tacoId, quantity: 1, unitPriceCents: prices[0] },
    { productId: aguaId, quantity: 1, unitPriceCents: prices[1] },
  ];
}

describe("venta en efectivo", () => {
  it("registra el neto, calcula cambio y repite sin descontar dos veces", () =>
    withRollback(db, async (tx) => {
      const setup = await counted(tx);
      const userId = await insertAuthUser(tx);
      const input = {
        merchantId: setup.merchant.id,
        branchId: setup.branchId,
        userId,
        idempotencyKey: key(),
        tenderedCents: 5000,
        lines: [{ productId: setup.tacoId, quantity: 1, unitPriceCents: 1000 }],
      };
      const first = await checkoutCash(tx as never, input);
      expect(first).toMatchObject({
        ok: true,
        totalCents: 1000,
        tenderedCents: 5000,
        changeCents: 4000,
        replayed: false,
      });
      const replay = await checkoutCash(tx as never, input);
      expect(replay).toMatchObject({
        ok: true,
        replayed: true,
        changeCents: 4000,
      });
      expect(
        await checkoutCash(tx as never, { ...input, tenderedCents: 6000 }),
      ).toMatchObject({ ok: false, error: "idempotency_conflict" });
      const [offer] = await tx
        .select()
        .from(branchOffers)
        .where(eq(branchOffers.productId, setup.tacoId));
      expect(offer.quantityOnHand).toBe(0);
    }));
  it("refleja el pago neto y el detalle en Ventas sin sumar el cambio", () =>
    withRollback(db, async (tx) => {
      const setup = await counted(tx);
      const userId = await insertAuthUser(tx);
      const result = await checkoutCash(tx as never, {
        merchantId: setup.merchant.id,
        branchId: setup.branchId,
        userId,
        idempotencyKey: key(),
        tenderedCents: 5000,
        lines: [{ productId: setup.tacoId, quantity: 1, unitPriceCents: 1000 }],
      });
      if (!result.ok) throw new Error(result.error);
      const [payment] = await tx
        .select()
        .from(menuManualPayments)
        .where(eq(menuManualPayments.saleOrderId, result.id));
      expect(payment).toMatchObject({
        amountCents: 1000,
        method: "cash",
        tenderedCents: 5000,
        changeCents: 4000,
        recordedBy: userId,
      });
      const summary = await getDailySummary(
        { db: tx as never },
        setup.merchant.id,
        setup.branchId,
      );
      expect(summary).toEqual({ totalCents: 1000, count: 1 });
      const history = await listRecentManualPayments(
        { db: tx as never },
        setup.merchant.id,
        setup.branchId,
        1,
        "hoy",
      );
      expect(history.cashTotalCents).toBe(1000);
      expect(history.payments).toHaveLength(1);
      expect(history.payments[0]).toMatchObject({
        orderId: result.id,
        origin: "caja",
        amountCents: 1000,
        tenderedCents: 5000,
        changeCents: 4000,
        lines: [{ name: "Taco", quantity: 1, totalCents: 1000 }],
      });
      const tomorrow = await listRecentManualPayments(
        {
          db: tx as never,
          now: () => new Date(Date.now() + 48 * 60 * 60 * 1000),
        },
        setup.merchant.id,
        setup.branchId,
        1,
        "hoy",
      );
      expect(tomorrow.cashTotalCents).toBe(0);
      expect(tomorrow.payments).toHaveLength(0);
    }));
  it("rechaza precios desactualizados y existencias reservadas sin registrar el pago", () =>
    withRollback(db, async (tx) => {
      const setup = await counted(tx);
      const userId = await insertAuthUser(tx);
      const input = {
        merchantId: setup.merchant.id,
        branchId: setup.branchId,
        userId,
        idempotencyKey: key(),
        tenderedCents: 5000,
        lines: [{ productId: setup.tacoId, quantity: 1, unitPriceCents: 999 }],
      };
      expect(await checkoutCash(tx as never, input)).toMatchObject({
        ok: false,
        error: "stale",
      });
      await tx
        .update(branchOffers)
        .set({ quantityReserved: 1 })
        .where(eq(branchOffers.productId, setup.tacoId));
      expect(
        await checkoutCash(tx as never, {
          ...input,
          lines: [{ ...input.lines[0], unitPriceCents: 1000 }],
        }),
      ).toMatchObject({ ok: false, error: "stale" });
      expect(
        await tx
          .select()
          .from(saleOrders)
          .where(eq(saleOrders.merchantId, setup.merchant.id)),
      ).toHaveLength(0);
      const [offer] = await tx
        .select()
        .from(branchOffers)
        .where(eq(branchOffers.productId, setup.tacoId));
      expect(offer.quantityOnHand).toBe(1);
    }));
  it("rechaza el efectivo insuficiente sin crear una venta", () =>
    withRollback(db, async (tx) => {
      const setup = await counted(tx);
      const userId = await insertAuthUser(tx);
      const result = await checkoutCash(tx as never, {
        merchantId: setup.merchant.id,
        branchId: setup.branchId,
        userId,
        idempotencyKey: key(),
        tenderedCents: 999,
        lines: [{ productId: setup.tacoId, quantity: 1, unitPriceCents: 1000 }],
      });
      expect(result).toMatchObject({ ok: false, error: "invalid" });
      expect(
        await tx
          .select()
          .from(saleOrders)
          .where(eq(saleOrders.merchantId, setup.merchant.id)),
      ).toHaveLength(0);
    }));
});

describe("venta en caja", () => {
  it("la revisión acotada no modifica apartados de otro comercio", () =>
    withRollback(db, async (tx) => {
      const first = await counted(tx);
      const second = await counted(tx);
      const start = new Date("2026-12-08T18:00:00.000Z");
      const pey = createMockPeyAdapter({ now: () => start });
      const saleA = await sellOne(tx, first, pey, start);
      const saleB = await sellOne(tx, second, pey, start);
      await tx
        .update(saleOrders)
        .set({ chargeId: null, idempotencyKey: key() })
        .where(eq(saleOrders.chargeId, saleA.charge.id));
      await tx
        .update(saleOrders)
        .set({ chargeId: null, idempotencyKey: key() })
        .where(eq(saleOrders.chargeId, saleB.charge.id));
      await reviewDueReservations(
        {
          db: tx as never,
          pey,
          now: () => new Date(start.getTime() + 11 * 60_000),
        },
        { merchantId: first.merchant.id },
      );
      const [a] = await tx
        .select()
        .from(saleOrders)
        .where(eq(saleOrders.merchantId, first.merchant.id));
      const [b] = await tx
        .select()
        .from(saleOrders)
        .where(eq(saleOrders.merchantId, second.merchant.id));
      expect(a.reservationStatus).toBe("released");
      expect(b.reservationStatus).toBe("held");
    }));
  it("no libera la reserva mientras el proveedor está creando el cobro", async () => {
    const setup = await counted(db as never);
    const start = new Date();
    const pey = createMockPeyAdapter({ now: () => start });
    const originalCreate = pey.createCodiQr;
    let notifyStarted!: () => void;
    let resume!: () => void;
    const started = new Promise<void>((resolve) => {
      notifyStarted = resolve;
    });
    const paused = new Promise<void>((resolve) => {
      resume = resolve;
    });
    pey.createCodiQr = async (request) => {
      notifyStarted();
      await paused;
      return originalCreate(request);
    };
    const checkout = sellOne(db as never, setup, pey, start);
    try {
      await started;
      await reviewDueReservations(
        {
          db,
          pey,
          now: () => new Date(start.getTime() + 11 * 60 * 1000),
        },
        { merchantId: setup.merchant.id },
      );
      const [sale] = await db
        .select()
        .from(saleOrders)
        .where(eq(saleOrders.merchantId, setup.merchant.id));
      const [offer] = await db
        .select()
        .from(branchOffers)
        .where(eq(branchOffers.productId, setup.tacoId));
      expect(sale.chargeId).not.toBeNull();
      expect(sale.reservationStatus).toBe("held");
      expect(offer.quantityReserved).toBe(1);
    } finally {
      resume();
      await checkout;
      await removeMerchant(setup.merchant.id);
    }
  });
  it("asocia el cobro al pedido antes de solicitar el instrumento al proveedor", () =>
    withRollback(db, async (tx) => {
      const setup = await counted(tx);
      const start = new Date("2026-12-08T18:00:00.000Z");
      const pey = createMockPeyAdapter({ now: () => start });
      const originalCreate = pey.createCodiQr;
      let linkedBeforeProvider = false;
      pey.createCodiQr = async (request) => {
        const [order] = await tx
          .select()
          .from(saleOrders)
          .where(eq(saleOrders.chargeId, request.chargeId));
        linkedBeforeProvider = !!order && order.atomicChargeLink;
        return originalCreate(request);
      };
      await sellOne(tx, setup, pey, start);
      expect(linkedBeforeProvider).toBe(true);
    }));
  it("libera una reserva segura sin cobro una sola vez y rechaza su reintento", () =>
    withRollback(db, async (tx) => {
      const setup = await counted(tx);
      const start = new Date("2026-12-08T18:00:00.000Z");
      const pey = createMockPeyAdapter({ now: () => start });
      const sold = await sellOne(tx, setup, pey, start);
      const attemptKey = key();
      const [sale] = await tx
        .update(saleOrders)
        .set({ chargeId: null, idempotencyKey: attemptKey })
        .where(eq(saleOrders.chargeId, sold.charge.id))
        .returning();
      const later = new Date(start.getTime() + 11 * 60 * 1000);
      const deps = { db: tx as never, pey, now: () => later };
      await reviewDueReservations(deps, { merchantId: setup.merchant.id });
      await reviewDueReservations(deps, { merchantId: setup.merchant.id });
      const [recovered] = await tx
        .select()
        .from(saleOrders)
        .where(eq(saleOrders.id, sale.id));
      const [offer] = await tx
        .select()
        .from(branchOffers)
        .where(eq(branchOffers.productId, setup.tacoId));
      expect(recovered.reservationStatus).toBe("released");
      expect(offer.quantityReserved).toBe(0);
      const retry = await checkoutRegisterSale(deps, {
        merchantId: setup.merchant.id,
        branchId: setup.branchId,
        idempotencyKey: attemptKey,
        lines: [{ productId: setup.tacoId, quantity: 1, unitPriceCents: 1000 }],
      });
      expect(retry.ok).toBe(false);
      expect(
        (
          await tx.select().from(saleOrders).where(eq(saleOrders.id, sale.id))
        )[0].chargeId,
      ).toBeNull();
    }));

  it("recupera el vínculo de un cobro anterior y conserva una reserva incierta", () =>
    withRollback(db, async (tx) => {
      const setup = await counted(tx);
      const start = new Date("2026-12-08T18:00:00.000Z");
      const pey = createMockPeyAdapter({ now: () => start });
      const sold = await sellOne(tx, setup, pey, start);
      const [sale] = await tx
        .update(saleOrders)
        .set({ chargeId: null, atomicChargeLink: false })
        .where(eq(saleOrders.chargeId, sold.charge.id))
        .returning();
      await tx
        .update(charges)
        .set({ status: "qr_uncertain", creationResult: "uncertain" })
        .where(eq(charges.id, sold.charge.id));
      await reviewDueReservations(
        {
          db: tx as never,
          pey,
          now: () => new Date(start.getTime() + 11 * 60 * 1000),
        },
        { merchantId: setup.merchant.id },
      );
      const [recovered] = await tx
        .select()
        .from(saleOrders)
        .where(eq(saleOrders.id, sale.id));
      expect(recovered.chargeId).toBe(sold.charge.id);
      expect(recovered.reservationStatus).toBe("held");
    }));

  it("conserva una reserva anterior sin evidencia de que el cobro no se inició", () =>
    withRollback(db, async (tx) => {
      const setup = await counted(tx);
      const start = new Date("2026-12-08T18:00:00.000Z");
      const pey = createMockPeyAdapter({ now: () => start });
      const sold = await sellOne(tx, setup, pey, start);
      const [sale] = await tx
        .update(saleOrders)
        .set({ chargeId: null, atomicChargeLink: false, idempotencyKey: key() })
        .where(eq(saleOrders.chargeId, sold.charge.id))
        .returning();
      await reviewDueReservations(
        {
          db: tx as never,
          pey,
          now: () => new Date(start.getTime() + 11 * 60 * 1000),
        },
        { merchantId: setup.merchant.id },
      );
      const [recovered] = await tx
        .select()
        .from(saleOrders)
        .where(eq(saleOrders.id, sale.id));
      expect(recovered.reservationStatus).toBe("held");
      expect(recovered.chargeId).toBeNull();
    }));
  it("guarda el inicio del carrito y las correcciones del total", () =>
    withRollback(db, async (tx) => {
      const setup = await offerPair(tx);
      const started = new Date(Date.now() - 30_000);
      const sold = await checkoutRegisterSale(
        { db: tx as never, pey: createMockPeyAdapter() },
        {
          merchantId: setup.merchant.id,
          branchId: setup.branchId,
          idempotencyKey: key(),
          lines: linesOf(setup.tacoId, setup.aguaId),
          cartStartedAt: started.toISOString(),
          priceCorrections: 2,
        },
      );
      if (!sold.ok) throw new Error(sold.error);
      const [order] = await tx
        .select()
        .from(saleOrders)
        .where(eq(saleOrders.chargeId, sold.charge.id));
      expect(order.priceCorrections).toBe(2);
      expect(order.cartStartedAt?.toISOString()).toBe(started.toISOString());
      const detail = await getMovementDetail(
        { db: tx as never },
        setup.merchant.id,
        sold.charge.id,
      );
      expect(detail?.sale?.priceCorrections).toBe(2);
      expect(detail?.sale?.qrWaitLabel).toMatch(/^\d+ s$/);
    }));

  it("cobra $30.00, Pey recibe $0.01 y el pago conciliado guarda 1 centavo", () =>
    withRollback(db, async (tx) => {
      const setup = await offerPair(tx);
      const calls: string[] = [];
      const pey = createRealPeyAdapter({
        apiKey: "pey-test",
        fetch: async (_url, init) => {
          calls.push(String(init?.body ?? ""));
          return new Response(
            JSON.stringify({ id: "AB12CD34EF", qrString: '{"TYP":1}' }),
            { status: 201, headers: { "content-type": "application/json" } },
          );
        },
      });
      const sold = await checkoutRegisterSale(
        { db: tx as never, pey },
        {
          merchantId: setup.merchant.id,
          branchId: setup.branchId,
          idempotencyKey: key(),
          lines: linesOf(setup.tacoId, setup.aguaId),
        },
      );
      expect(sold.ok).toBe(true);
      if (!sold.ok) return;
      expect(sold.charge.amountCents).toBe(3000);
      expect(JSON.parse(calls[0]).amount).toBe(0.01);

      const [qr] = await tx
        .select()
        .from(codiQrs)
        .where(eq(codiQrs.chargeId, sold.charge.id));
      const paid = await recordPeyPayment(
        { db: tx as never },
        `msg_${randomUUID()}`,
        {
          kind: "qr",
          transactionId: `tx-${randomUUID()}`,
          codiQrId: qr.peyQrId,
          chargeId: sold.charge.id,
          amountCents: 1,
          numRef: qr.numRef,
          concept: null,
          bankAccountId: setup.merchant.peyBankAccountId,
          paidAt: new Date("2026-12-08T18:00:00.000Z"),
        },
      );
      expect(paid).toEqual({ outcome: "paid", duplicate: false });
      const detail = await getMovementDetail(
        { db: tx as never },
        setup.merchant.id,
        sold.charge.id,
      );
      expect(detail?.requestedCents).toBe(3000);
      expect(detail?.receivedCents).toBe(1);
      expect(detail?.sale).toMatchObject({
        originLabel: "Caja",
        totalCents: 3000,
      });
      expect(detail?.sale?.lines).toHaveLength(2);
    }));

  it("la última unidad solo se reserva una vez", async () => {
    const merchant = await insertMerchant(db as never);
    try {
      const [branch] = await db
        .select({ id: branches.id })
        .from(branches)
        .where(eq(branches.merchantId, merchant.id));
      const created = await createProduct(db, merchant.id, {
        name: "Taco",
        category: "Tacos",
        description: null,
        basePriceCents: 1000,
        kind: "item",
      });
      if (!created.ok) throw new Error(created.error);
      await assignProductToBranch(
        db,
        merchant.id,
        created.productId,
        branch.id,
      );
      await updateBranchOffer(db, merchant.id, created.productId, branch.id, {
        availability: "available",
        priceCentsOverride: null,
        trackStock: true,
        visiblePublicly: false,
      });
      await db
        .update(branchOffers)
        .set({ quantityOnHand: 1 })
        .where(eq(branchOffers.productId, created.productId));
      const pey = createMockPeyAdapter();
      const attempt = (idempotencyKey: string) =>
        checkoutRegisterSale(
          { db, pey },
          {
            merchantId: merchant.id,
            branchId: branch.id,
            idempotencyKey,
            lines: [
              {
                productId: created.productId,
                quantity: 1,
                unitPriceCents: 1000,
              },
            ],
          },
        );
      const [first, second] = await Promise.all([
        attempt(key()),
        attempt(key()),
      ]);
      expect([first, second].filter((result) => result.ok)).toHaveLength(1);
      const [offer] = await db
        .select()
        .from(branchOffers)
        .where(eq(branchOffers.productId, created.productId));
      expect(offer.quantityReserved).toBe(1);
      expect(offer.quantityOnHand).toBe(1);
    } finally {
      await removeMerchant(merchant.id);
    }
  });

  it("repetir el pago no consume la reserva dos veces", () =>
    withRollback(db, async (tx) => {
      const setup = await counted(tx);
      const pey = createMockPeyAdapter();
      const sold = await sellOne(tx, setup, pey);
      const [qr] = await tx
        .select()
        .from(codiQrs)
        .where(eq(codiQrs.chargeId, sold.charge.id));
      const notice = payNotice(
        qr,
        setup.merchant.peyBankAccountId,
        sold.charge.id,
      );
      const webhookId = `msg_${randomUUID()}`;
      await recordPeyPayment({ db: tx as never }, webhookId, notice);
      const again = await recordPeyPayment(
        { db: tx as never },
        webhookId,
        notice,
      );
      expect(again.duplicate).toBe(true);
      const [offer] = await tx
        .select()
        .from(branchOffers)
        .where(eq(branchOffers.productId, setup.tacoId));
      expect(offer.quantityOnHand).toBe(0);
      expect(offer.quantityReserved).toBe(0);
    }));

  it("un segundo pago queda en revisión y no descuenta de nuevo", () =>
    withRollback(db, async (tx) => {
      const setup = await counted(tx);
      const sold = await sellOne(tx, setup, createMockPeyAdapter());
      const [qr] = await tx
        .select()
        .from(codiQrs)
        .where(eq(codiQrs.chargeId, sold.charge.id));
      await recordPeyPayment(
        { db: tx as never },
        `msg_${randomUUID()}`,
        payNotice(qr, setup.merchant.peyBankAccountId, sold.charge.id),
      );
      const extra = await recordPeyPayment(
        { db: tx as never },
        `msg_${randomUUID()}`,
        payNotice(qr, setup.merchant.peyBankAccountId, sold.charge.id),
      );
      expect(extra).toEqual({ outcome: "incident", duplicate: false });
      const [incident] = await tx
        .select()
        .from(paymentIncidents)
        .where(eq(paymentIncidents.chargeId, sold.charge.id));
      expect(incident.type).toBe("review_payment");
      const rows = await tx
        .select()
        .from(payments)
        .where(eq(payments.codiQrId, qr.id));
      expect(rows).toHaveLength(2);
      const [offer] = await tx
        .select()
        .from(branchOffers)
        .where(eq(branchOffers.productId, setup.tacoId));
      expect(offer.quantityOnHand).toBe(0);
    }));

  it("cambiar el precio después no altera el renglón vendido", () =>
    withRollback(db, async (tx) => {
      const setup = await offerPair(tx);
      const sold = await checkoutRegisterSale(
        { db: tx as never, pey: createMockPeyAdapter() },
        {
          merchantId: setup.merchant.id,
          branchId: setup.branchId,
          idempotencyKey: key(),
          lines: linesOf(setup.tacoId, setup.aguaId),
        },
      );
      expect(sold.ok).toBe(true);
      await updateProduct(tx as never, setup.merchant.id, setup.tacoId, {
        name: "Taco",
        category: "Tacos",
        description: null,
        basePriceCents: 5000,
        kind: "item",
      });
      if (!sold.ok) return;
      const rows = await tx
        .select()
        .from(saleLines)
        .innerJoin(saleOrders, eq(saleOrders.id, saleLines.saleOrderId))
        .where(eq(saleOrders.chargeId, sold.charge.id));
      expect(
        rows.find((row) => row.sale_lines.nameSnapshot === "Taco")?.sale_lines
          .unitPriceCents,
      ).toBe(2000);
      const [product] = await tx
        .select()
        .from(products)
        .where(eq(products.id, setup.tacoId));
      expect(product.basePriceCents).toBe(5000);
    }));

  it("otro negocio no cobra ni lee la venta", () =>
    withRollback(db, async (tx) => {
      const setup = await offerPair(tx);
      const intruder = await insertMerchant(tx, "Otro");
      const foreign = await checkoutRegisterSale(
        { db: tx as never, pey: createMockPeyAdapter() },
        {
          merchantId: intruder.id,
          branchId: setup.branchId,
          idempotencyKey: key(),
          lines: linesOf(setup.tacoId, setup.aguaId),
        },
      );
      expect(foreign.ok).toBe(false);
      const sold = await checkoutRegisterSale(
        { db: tx as never, pey: createMockPeyAdapter() },
        {
          merchantId: setup.merchant.id,
          branchId: setup.branchId,
          idempotencyKey: key(),
          lines: linesOf(setup.tacoId, setup.aguaId),
        },
      );
      if (!sold.ok) throw new Error("venta");
      expect(
        await getMovementDetail(
          { db: tx as never },
          intruder.id,
          sold.charge.id,
        ),
      ).toBeNull();
    }));

  it("al vencer sin pago la unidad vuelve y repetir no libera de más", () =>
    withRollback(db, async (tx) => {
      const setup = await counted(tx);
      const start = new Date("2026-12-08T18:00:00.000Z");
      const pey = createMockPeyAdapter({ now: () => start });
      const sold = await sellOne(tx, setup, pey, start);
      const later = new Date(start.getTime() + 11 * 60 * 1000);
      const first = await reviewSaleReservation(
        { db: tx as never, pey, now: () => later },
        setup.merchant.id,
        sold.charge.id,
      );
      const second = await reviewSaleReservation(
        { db: tx as never, pey, now: () => later },
        setup.merchant.id,
        sold.charge.id,
      );
      expect(first.action).toBe("released");
      expect(second.action).toBe("none");
      const [offer] = await tx
        .select()
        .from(branchOffers)
        .where(eq(branchOffers.productId, setup.tacoId));
      expect(offer.quantityOnHand).toBe(1);
      expect(offer.quantityReserved).toBe(0);
    }));

  it("si Pey no responde, la reserva sigue apartada", () =>
    withRollback(db, async (tx) => {
      const setup = await counted(tx);
      const start = new Date("2026-12-08T18:00:00.000Z");
      const pey = createMockPeyAdapter({ now: () => start });
      const sold = await sellOne(tx, setup, pey, start);
      pey.queryCodiQrPayments = async () => ({
        status: "unavailable",
        reason: "caído",
      });
      const review = await reviewSaleReservation(
        {
          db: tx as never,
          pey,
          now: () => new Date(start.getTime() + 11 * 60 * 1000),
        },
        setup.merchant.id,
        sold.charge.id,
      );
      expect(review.action).toBe("kept");
      const [offer] = await tx
        .select()
        .from(branchOffers)
        .where(eq(branchOffers.productId, setup.tacoId));
      expect(offer.quantityReserved).toBe(1);
    }));

  it("si el pago del enlace sigue en proceso, la reserva no se libera", () =>
    withRollback(db, async (tx) => {
      const setup = await counted(tx);
      const start = new Date("2026-12-08T18:00:00.000Z");
      const pey = createMockPeyAdapter({ now: () => start });
      const sold = await sellOne(tx, setup, pey, start);
      await tx.insert(paymentLinks).values({
        chargeId: sold.charge.id,
        peyPaymentLinkId: `link-${randomUUID()}`,
        url: "https://pey.example/pago",
        expiresAt: new Date(start.getTime() + 600_000),
      });
      pey.queryPaymentLink = async () => ({
        status: "ok",
        state: "processing",
        transaction: null,
      });
      const review = await reviewSaleReservation(
        {
          db: tx as never,
          pey,
          now: () => new Date(start.getTime() + 11 * 60 * 1000),
        },
        setup.merchant.id,
        sold.charge.id,
      );
      expect(review.action).toBe("kept");
      const [offer] = await tx
        .select()
        .from(branchOffers)
        .where(eq(branchOffers.productId, setup.tacoId));
      expect(offer.quantityReserved).toBe(1);
    }));

  it("un pago que llega después de liberar no desplaza la segunda venta", () =>
    withRollback(db, async (tx) => {
      const setup = await counted(tx);
      const start = new Date("2026-12-08T18:00:00.000Z");
      const pey = createMockPeyAdapter({ now: () => start });
      const firstSale = await sellOne(tx, setup, pey, start);
      await reviewSaleReservation(
        {
          db: tx as never,
          pey,
          now: () => new Date(start.getTime() + 11 * 60 * 1000),
        },
        setup.merchant.id,
        firstSale.charge.id,
      );
      const secondSale = await sellOne(tx, setup, pey, start);
      const [secondQr] = await tx
        .select()
        .from(codiQrs)
        .where(eq(codiQrs.chargeId, secondSale.charge.id));
      await recordPeyPayment(
        { db: tx as never },
        `msg_${randomUUID()}`,
        payNotice(
          secondQr,
          setup.merchant.peyBankAccountId,
          secondSale.charge.id,
        ),
      );
      const [firstQr] = await tx
        .select()
        .from(codiQrs)
        .where(eq(codiQrs.chargeId, firstSale.charge.id));
      const late = await recordPeyPayment(
        { db: tx as never },
        `msg_${randomUUID()}`,
        payNotice(
          firstQr,
          setup.merchant.peyBankAccountId,
          firstSale.charge.id,
        ),
      );
      expect(late.outcome).toBe("incident");
      const [offer] = await tx
        .select()
        .from(branchOffers)
        .where(eq(branchOffers.productId, setup.tacoId));
      expect(offer.quantityOnHand).toBe(0);
      const [secondOrder] = await tx
        .select()
        .from(saleOrders)
        .where(eq(saleOrders.chargeId, secondSale.charge.id));
      expect(secondOrder.reservationStatus).toBe("consumed");
    }));

  it("el webhook y el vencimiento dejan la reserva en un solo estado", async () => {
    const merchant = await insertMerchant(db as never);
    try {
      const [branch] = await db
        .select({ id: branches.id })
        .from(branches)
        .where(eq(branches.merchantId, merchant.id));
      const created = await createProduct(db, merchant.id, {
        name: "Taco",
        category: "Tacos",
        description: null,
        basePriceCents: 1000,
        kind: "item",
      });
      if (!created.ok) throw new Error(created.error);
      await assignProductToBranch(
        db,
        merchant.id,
        created.productId,
        branch.id,
      );
      await updateBranchOffer(db, merchant.id, created.productId, branch.id, {
        availability: "available",
        priceCentsOverride: null,
        trackStock: true,
        visiblePublicly: false,
      });
      await db
        .update(branchOffers)
        .set({ quantityOnHand: 1 })
        .where(eq(branchOffers.productId, created.productId));
      const start = new Date("2026-12-08T18:00:00.000Z");
      const pey = createMockPeyAdapter({ now: () => start });
      const sold = await checkoutRegisterSale(
        { db, pey, now: () => start },
        {
          merchantId: merchant.id,
          branchId: branch.id,
          idempotencyKey: key(),
          lines: [
            { productId: created.productId, quantity: 1, unitPriceCents: 1000 },
          ],
        },
      );
      if (!sold.ok) throw new Error(sold.error);
      const [qr] = await db
        .select()
        .from(codiQrs)
        .where(eq(codiQrs.chargeId, sold.charge.id));
      const later = new Date(start.getTime() + 11 * 60 * 1000);
      await Promise.all([
        recordPeyPayment(
          { db },
          `msg_${randomUUID()}`,
          payNotice(qr, merchant.peyBankAccountId, sold.charge.id),
        ),
        reviewSaleReservation(
          { db, pey, now: () => later },
          merchant.id,
          sold.charge.id,
        ),
      ]);
      const [offer] = await db
        .select()
        .from(branchOffers)
        .where(eq(branchOffers.productId, created.productId));
      const [order] = await db
        .select()
        .from(saleOrders)
        .where(eq(saleOrders.chargeId, sold.charge.id));
      expect(["consumed", "released"]).toContain(order.reservationStatus);
      expect(offer.quantityReserved).toBe(0);
      expect(offer.quantityOnHand).toBe(
        order.reservationStatus === "consumed" ? 0 : 1,
      );
    } finally {
      await removeMerchant(merchant.id);
    }
  });
});

type Setup = Awaited<ReturnType<typeof offerPair>>;

async function counted(tx: Parameters<Parameters<typeof withRollback>[1]>[0]) {
  const setup = await offerPair(tx, [1000, 1000]);
  await updateBranchOffer(
    tx as never,
    setup.merchant.id,
    setup.tacoId,
    setup.branchId,
    {
      availability: "available",
      priceCentsOverride: null,
      trackStock: true,
      visiblePublicly: false,
    },
  );
  await tx
    .update(branchOffers)
    .set({ quantityOnHand: 1 })
    .where(eq(branchOffers.productId, setup.tacoId));
  return setup;
}

async function sellOne(
  tx: Parameters<Parameters<typeof withRollback>[1]>[0],
  setup: Setup,
  pey: ReturnType<typeof createMockPeyAdapter>,
  now = new Date("2026-12-08T18:00:00.000Z"),
) {
  const sold = await checkoutRegisterSale(
    { db: tx as never, pey, now: () => now },
    {
      merchantId: setup.merchant.id,
      branchId: setup.branchId,
      idempotencyKey: key(),
      lines: [{ productId: setup.tacoId, quantity: 1, unitPriceCents: 1000 }],
    },
  );
  if (!sold.ok) throw new Error(sold.error);
  return sold;
}

async function removeMerchant(merchantId: string) {
  const chargeRows = await db
    .select({ id: charges.id })
    .from(charges)
    .where(eq(charges.merchantId, merchantId));
  const chargeIds = chargeRows.map((row) => row.id);
  if (chargeIds.length > 0) {
    await db
      .delete(paymentIncidents)
      .where(inArray(paymentIncidents.chargeId, chargeIds));
    await db
      .update(charges)
      .set({ status: "created", paidPaymentId: null })
      .where(inArray(charges.id, chargeIds));
    const qrRows = await db
      .select({ id: codiQrs.id })
      .from(codiQrs)
      .where(inArray(codiQrs.chargeId, chargeIds));
    if (qrRows.length > 0) {
      const qrIds = qrRows.map((row) => row.id);
      await db
        .delete(paymentEvents)
        .where(inArray(paymentEvents.codiQrId, qrIds));
      await db.delete(payments).where(inArray(payments.codiQrId, qrIds));
    }
    await db.delete(codiQrs).where(inArray(codiQrs.chargeId, chargeIds));
    await db
      .delete(paymentLinks)
      .where(inArray(paymentLinks.chargeId, chargeIds));
  }
  const orders = await db
    .select({ id: saleOrders.id })
    .from(saleOrders)
    .where(eq(saleOrders.merchantId, merchantId));
  if (orders.length > 0) {
    await db.delete(saleLines).where(
      inArray(
        saleLines.saleOrderId,
        orders.map((row) => row.id),
      ),
    );
  }
  await db.delete(saleOrders).where(eq(saleOrders.merchantId, merchantId));
  await db.delete(branchOffers).where(eq(branchOffers.merchantId, merchantId));
  if (chargeIds.length > 0) {
    await db.delete(charges).where(inArray(charges.id, chargeIds));
  }
  await db.delete(products).where(eq(products.merchantId, merchantId));
  await db
    .delete(productCategories)
    .where(eq(productCategories.merchantId, merchantId));
  await db.delete(branches).where(eq(branches.merchantId, merchantId));
  await db.delete(merchants).where(eq(merchants.id, merchantId));
}

function payNotice(
  qr: { peyQrId: string; numRef: number },
  account: string,
  chargeId: string,
): Extract<PeyPaymentNotice, { kind: "qr" }> {
  return {
    kind: "qr",
    transactionId: `tx-${randomUUID()}`,
    codiQrId: qr.peyQrId,
    chargeId,
    amountCents: 1,
    numRef: qr.numRef,
    concept: null,
    bankAccountId: account,
    paidAt: new Date("2026-12-08T18:05:00.000Z"),
  };
}

describe("comanda creada en caja", () => {
  it("ordena cada columna por fecha de creación, de la más nueva a la más antigua", () =>
    withRollback(db, async (tx) => {
      const { createRegisterOrder } = await import("./order");
      const { listKitchen, acceptReviewedMenuOrder } =
        await import("@/modules/menu/kitchen");
      const setup = await offerPair(tx);
      const ids: string[] = [];
      for (let index = 0; index < 4; index++) {
        const result = await createRegisterOrder(tx as never, {
          merchantId: setup.merchant.id,
          branchId: setup.branchId,
          idempotencyKey: key(),
          customerName: `Cliente ${index}`,
          deliveryMethod: "pickup",
          expectedDeliveryFeeCents: 0,
          lines: [
            { productId: setup.tacoId, quantity: 1, unitPriceCents: 2000 },
          ],
        });
        if (!result.ok) throw new Error(result.error);
        ids.push(result.id);
        await tx
          .update(saleOrders)
          .set({ createdAt: new Date(2026, 0, index + 1) })
          .where(eq(saleOrders.id, result.id));
      }
      for (const id of [ids[0], ids[2]]) {
        expect(
          await acceptReviewedMenuOrder(tx as never, {
            merchantId: setup.merchant.id,
            branchId: setup.branchId,
            orderId: id,
          }),
        ).toMatchObject({ ok: true });
      }
      const cards = await listKitchen(
        tx as never,
        setup.merchant.id,
        setup.branchId,
      );
      const newest = cards.find((card) => card.id === ids[3]);
      const createdAt = new Date(2026, 0, 4);
      expect(newest?.createdAt).toBe(createdAt.toISOString());
      expect(newest?.createdAtLabel).toBe(
        new Intl.DateTimeFormat("es-MX", {
          timeZone: "America/Mexico_City",
          dateStyle: "medium",
          timeStyle: "short",
        }).format(createdAt),
      );
      expect(
        cards
          .filter((card) => card.fulfillment === "pending")
          .map((card) => card.id),
      ).toEqual([ids[3], ids[1]]);
      expect(
        cards
          .filter((card) => card.fulfillment === "confirmed")
          .map((card) => card.id),
      ).toEqual([ids[2], ids[0]]);
    }));

  it("libera el apartado al vencer o cancelar antes de confirmar", () =>
    withRollback(db, async (tx) => {
      const { createRegisterOrder } = await import("./order");
      const { releaseDueManualReservations } = await import("./reservation");
      const { cancelMenuOrder, acceptReviewedMenuOrder } =
        await import("@/modules/menu/kitchen");
      const setup = await counted(tx);
      const input = {
        merchantId: setup.merchant.id,
        branchId: setup.branchId,
        idempotencyKey: key(),
        customerName: "Cliente",
        deliveryMethod: "pickup" as const,
        expectedDeliveryFeeCents: 0,
        lines: [{ productId: setup.tacoId, quantity: 1, unitPriceCents: 1000 }],
      };
      const order = await createRegisterOrder(tx as never, input);
      if (!order.ok) throw new Error(order.error);
      await tx
        .update(saleOrders)
        .set({ reservationExpiresAt: new Date(Date.now() - 1000) })
        .where(eq(saleOrders.id, order.id));
      await releaseDueManualReservations(tx as never, setup.merchant.id);
      const [released] = await tx
        .select()
        .from(branchOffers)
        .where(eq(branchOffers.productId, setup.tacoId));
      expect(released.quantityOnHand).toBe(1);
      expect(released.quantityReserved).toBe(0);
      const replacement = await createRegisterOrder(tx as never, {
        ...input,
        idempotencyKey: key(),
      });
      if (!replacement.ok) throw new Error(replacement.error);
      expect(
        await acceptReviewedMenuOrder(tx as never, {
          merchantId: setup.merchant.id,
          branchId: setup.branchId,
          orderId: order.id,
        }),
      ).toMatchObject({ ok: false, error: "stock" });
      expect(
        await cancelMenuOrder(tx as never, {
          merchantId: setup.merchant.id,
          branchId: setup.branchId,
          orderId: replacement.id,
        }),
      ).toMatchObject({ ok: true });
      const [restored] = await tx
        .select()
        .from(branchOffers)
        .where(eq(branchOffers.productId, setup.tacoId));
      expect(restored.quantityOnHand).toBe(1);
      expect(restored.quantityReserved).toBe(0);
    }));

  it("acepta productos ocultos, descuenta inventario, registra pagos y lo restaura al cancelar", () =>
    withRollback(db, async (tx) => {
      const { createRegisterOrder } = await import("./order");
      const {
        listKitchen,
        advanceKitchenOrder,
        cancelMenuOrder,
        acceptReviewedMenuOrder,
      } = await import("@/modules/menu/kitchen");
      const { recordManualMenuPayment } =
        await import("@/modules/menu/manual-payments");
      const setup = await counted(tx);
      const input = {
        merchantId: setup.merchant.id,
        branchId: setup.branchId,
        idempotencyKey: key(),
        customerName: "Cliente",
        deliveryMethod: "pickup" as const,
        expectedDeliveryFeeCents: 0,
        lines: [{ productId: setup.tacoId, quantity: 1, unitPriceCents: 1000 }],
      };
      const created = await createRegisterOrder(tx as never, input);
      expect(created.ok).toBe(true);
      if (!created.ok) throw new Error(created.error);
      expect(await createRegisterOrder(tx as never, input)).toMatchObject({
        ok: true,
        id: created.id,
        replayed: true,
      });
      expect(
        await createRegisterOrder(tx as never, {
          ...input,
          customerName: "Otro",
        }),
      ).toMatchObject({ ok: false, error: "idempotency_conflict" });
      const [offer] = await tx
        .select()
        .from(branchOffers)
        .where(eq(branchOffers.productId, setup.tacoId));
      expect(offer.quantityOnHand).toBe(1);
      expect(offer.quantityReserved).toBe(1);
      expect(
        await createRegisterOrder(tx as never, {
          ...input,
          idempotencyKey: key(),
        }),
      ).toMatchObject({ ok: false, error: "stale" });
      expect(
        await listKitchen(tx as never, setup.merchant.id, setup.branchId),
      ).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            id: created.id,
            origin: "comanda_caja",
            paymentMethod: "pending",
            fulfillment: "pending",
          }),
        ]),
      );
      expect(
        await recordManualMenuPayment(tx as never, {
          merchantId: setup.merchant.id,
          branchId: setup.branchId,
          userId: null as never,
          orderId: created.id,
          idempotencyKey: key(),
          amountCents: 500,
          method: "cash",
        }),
      ).toMatchObject({ ok: true, balanceCents: 500 });
      expect(
        await acceptReviewedMenuOrder(tx as never, {
          merchantId: setup.merchant.id,
          branchId: setup.branchId,
          orderId: created.id,
        }),
      ).toMatchObject({ ok: true });
      const [consumed] = await tx
        .select()
        .from(branchOffers)
        .where(eq(branchOffers.productId, setup.tacoId));
      expect(consumed.quantityOnHand).toBe(0);
      expect(consumed.quantityReserved).toBe(0);
      expect(
        await advanceKitchenOrder(tx as never, {
          merchantId: setup.merchant.id,
          branchId: setup.branchId,
          orderId: created.id,
          step: "preparing",
        }),
      ).toMatchObject({ ok: true });
      expect(
        await cancelMenuOrder(tx as never, {
          merchantId: setup.merchant.id,
          branchId: setup.branchId,
          orderId: created.id,
        }),
      ).toMatchObject({ ok: true });
      const [restored] = await tx
        .select()
        .from(branchOffers)
        .where(eq(branchOffers.productId, setup.tacoId));
      expect(restored.quantityOnHand).toBe(1);
    }));
});
