import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { eq, inArray } from "drizzle-orm";
import { createRealPeyAdapter } from "@/adapters/pey/real";
import {
  branches,
  branchOffers,
  merchants,
  menuManualPayments,
  paymentLinks,
  productCategories,
  products,
  saleLines,
  saleOrders,
  stockAdjustments,
} from "@/adapters/db/schema";
import {
  createTestDb,
  insertAuthUser,
  insertMerchant,
  withRollback,
} from "@/adapters/db/testing";
import {
  adjustOfferStock,
  assignProductToBranch,
  createProduct,
  productPhotoKey,
  setProductPhoto,
  updateBranchOffer,
} from "@/modules/catalog/service";
import { recordPeyPayment } from "@/modules/payments/service";
import { checkoutRegisterSale } from "@/modules/register/checkout";
import {
  getMovementDetail,
  listRecentManualPayments,
} from "@/modules/sales/service";
import { releaseHeldReservation } from "@/modules/register/reservation";
import {
  acceptReviewedMenuOrder,
  cancelMenuOrder,
  advanceKitchenOrder,
  listKitchen,
} from "./kitchen";
import { publicPhotoKey, saveBranchPublication } from "./service";
import { getTrackedOrder } from "./tracking";
import { createManualMenuOrder } from "./manual-checkout";
import { recordManualMenuPayment } from "./manual-payments";

const { db, close } = createTestDb();
afterAll(close);

async function publishedMenu(
  tx: Parameters<Parameters<typeof withRollback>[1]>[0],
) {
  const merchant = await insertMerchant(tx);
  const userId = await insertAuthUser(tx);
  const [branch] = await tx
    .select({ id: branches.id })
    .from(branches)
    .where(eq(branches.merchantId, merchant.id));
  const names = ["Taco", "Agua", "Guacamole"] as const;
  const ids: string[] = [];
  for (const name of names) {
    const created = await createProduct(tx as never, merchant.id, {
      name,
      category: "Tacos",
      description: null,
      basePriceCents: 1000,
      kind: "item",
    });
    if (!created.ok) throw new Error(created.error);
    await assignProductToBranch(
      tx as never,
      merchant.id,
      created.productId,
      branch.id,
    );
    await updateBranchOffer(
      tx as never,
      merchant.id,
      created.productId,
      branch.id,
      {
        availability: "available",
        priceCentsOverride: null,
        trackStock: name === "Guacamole",
        visiblePublicly: true,
      },
    );
    if (name === "Guacamole") {
      await adjustOfferStock(tx as never, {
        merchantId: merchant.id,
        productId: created.productId,
        branchId: branch.id,
        delta: 1,
        reason: "Inicio",
        userId,
      });
    }
    ids.push(created.productId);
  }
  await saveBranchPublication(tx as never, merchant.id, branch.id, {
    address: "Calle Centro 1",
    whatsappPhone: "",
    published: true,
    ordersPaused: false,
    menuTransferEnabled: true,
    menuTransferInstructions: "Contacta al negocio para transferir",
  });
  await tx
    .update(merchants)
    .set({ whatsappPhone: "5511111111" })
    .where(eq(merchants.id, merchant.id));
  const [row] = await tx
    .select({ publicCode: merchants.publicCode })
    .from(merchants)
    .where(eq(merchants.id, merchant.id));
  return {
    merchant,
    branchId: branch.id,
    publicCode: row.publicCode,
    productIds: ids,
    userId,
  };
}

function threeLines(ids: string[]) {
  return ids.map((productId) => ({
    productId,
    quantity: 1,
    unitPriceCents: 1000,
  }));
}

describe("pedido del menú", () => {
  it("aísla comandas y abonos por comercio y sucursal", () =>
    withRollback(db, async (tx) => {
      const owner = await publishedMenu(tx);
      const other = await publishedMenu(tx);
      const order = await createManualMenuOrder(tx as never, {
        merchantId: owner.merchant.id,
        branchId: owner.branchId,
        idempotencyKey: randomUUID(),
        whatsapp: "5512345678",
        customerName: "Ana",
        lines: [threeLines(owner.productIds)[0]],
        paymentMethod: "cash",
        deliveryMethod: "pickup",
        deliveryAddress: null,
      });
      if (!order.ok || !order.accessToken) throw new Error("pedido");
      expect(
        await listKitchen(tx as never, other.merchant.id, other.branchId),
      ).toEqual([]);
      expect(
        await listKitchen(tx as never, owner.merchant.id, other.branchId),
      ).toEqual([]);
      expect(
        await recordManualMenuPayment(tx as never, {
          merchantId: other.merchant.id,
          branchId: other.branchId,
          userId: other.userId,
          orderId: order.id,
          idempotencyKey: randomUUID(),
          amountCents: 1000,
          method: "cash",
        }),
      ).toMatchObject({ ok: false, error: "not_found" });
      expect(
        await acceptReviewedMenuOrder(tx as never, {
          merchantId: owner.merchant.id,
          branchId: other.branchId,
          orderId: order.id,
        }),
      ).toMatchObject({ ok: false, error: "not_found" });
      expect(
        await cancelMenuOrder(tx as never, {
          merchantId: other.merchant.id,
          branchId: other.branchId,
          orderId: order.id,
        }),
      ).toMatchObject({ ok: false });
      expect(await getTrackedOrder(tx as never, "0".repeat(32))).toBeNull();
      expect(
        await getTrackedOrder(tx as never, order.accessToken),
      ).toMatchObject({ totalCents: 1000, fulfillment: "pending" });
    }));

  it("aparta inventario por el plazo de la sucursal y revisa pagos tardíos", () =>
    withRollback(db, async (tx) => {
      const setup = await publishedMenu(tx);
      await tx
        .update(branches)
        .set({ menuReservationMinutes: 120 })
        .where(eq(branches.id, setup.branchId));
      const order = await createManualMenuOrder(tx as never, {
        merchantId: setup.merchant.id,
        branchId: setup.branchId,
        idempotencyKey: randomUUID(),
        whatsapp: "5512345678",
        customerName: "Ana",
        lines: [threeLines(setup.productIds)[2]],
        paymentMethod: "transfer",
        deliveryMethod: "pickup",
        deliveryAddress: null,
      });
      if (!order.ok || !order.accessToken) throw new Error("pedido");
      const [stored] = await tx
        .select()
        .from(saleOrders)
        .where(eq(saleOrders.id, order.id));
      expect(stored.reservationStatus).toBe("held");
      expect(
        stored.reservationExpiresAt!.getTime() - stored.createdAt.getTime(),
      ).toBeGreaterThan(119 * 60_000);
      const [reserved] = await tx
        .select()
        .from(branchOffers)
        .where(eq(branchOffers.productId, setup.productIds[2]));
      expect(reserved.quantityReserved).toBe(1);
      await tx
        .update(saleOrders)
        .set({ reservationExpiresAt: new Date(Date.now() - 1000) })
        .where(eq(saleOrders.id, order.id));
      const payment = await recordManualMenuPayment(tx as never, {
        merchantId: setup.merchant.id,
        branchId: setup.branchId,
        orderId: order.id,
        userId: setup.userId,
        idempotencyKey: randomUUID(),
        amountCents: 1000,
        method: "transfer",
      });
      expect(payment.ok).toBe(true);
      expect(
        (await getTrackedOrder(tx as never, order.accessToken))?.paymentStatus,
      ).toBe("incident");
      expect(
        (await listKitchen(tx as never, setup.merchant.id, setup.branchId))[0]
          ?.manualPaymentReview,
      ).toBe(true);
      expect(
        await acceptReviewedMenuOrder(tx as never, {
          merchantId: setup.merchant.id,
          branchId: setup.branchId,
          orderId: order.id,
        }),
      ).toEqual({ ok: true });
      expect(
        await cancelMenuOrder(tx as never, {
          merchantId: setup.merchant.id,
          branchId: setup.branchId,
          orderId: order.id,
        }),
      ).toEqual({ ok: true });
      const [restored] = await tx
        .select()
        .from(branchOffers)
        .where(eq(branchOffers.productId, setup.productIds[2]));
      expect(restored.quantityReserved).toBe(0);
      expect(restored.quantityOnHand).toBe(1);
    }));

  it("rechaza modalidades deshabilitadas por sucursal", () =>
    withRollback(db, async (tx) => {
      const setup = await publishedMenu(tx);
      await tx
        .update(branches)
        .set({ menuDeliveryEnabled: false, menuTransferEnabled: false })
        .where(eq(branches.id, setup.branchId));
      const input = {
        merchantId: setup.merchant.id,
        branchId: setup.branchId,
        idempotencyKey: randomUUID(),
        whatsapp: "5512345678",
        customerName: "Ana",
        lines: [threeLines(setup.productIds)[0]],
        paymentMethod: "transfer" as const,
        deliveryMethod: "pickup" as const,
        deliveryAddress: null,
      };
      expect(await createManualMenuOrder(tx as never, input)).toEqual({
        ok: false,
        error: "unavailable",
      });
      expect(
        await createManualMenuOrder(tx as never, {
          ...input,
          paymentMethod: "cash",
          deliveryMethod: "delivery",
          deliveryAddress: "Calle 1",
        }),
      ).toEqual({ ok: false, error: "unavailable" });
    }));
  it("al confirmar usa la configuración de inventario vigente y devuelve lo descontado", () =>
    withRollback(db, async (tx) => {
      const setup = await publishedMenu(tx);
      const order = await createManualMenuOrder(tx as never, {
        merchantId: setup.merchant.id,
        branchId: setup.branchId,
        idempotencyKey: randomUUID(),
        whatsapp: "5512345678",
        customerName: "Ana",
        lines: [
          threeLines(setup.productIds)[0],
          threeLines(setup.productIds)[2],
        ],
        paymentMethod: "cash",
        deliveryMethod: "pickup",
        deliveryAddress: null,
      });
      if (!order.ok) throw new Error("pedido");
      const offer = {
        availability: "available" as const,
        priceCentsOverride: null,
        visiblePublicly: true,
      };
      expect(
        (
          await updateBranchOffer(
            tx as never,
            setup.merchant.id,
            setup.productIds[0],
            setup.branchId,
            { ...offer, trackStock: true },
          )
        ).ok,
      ).toBe(true);
      expect(
        await adjustOfferStock(tx as never, {
          merchantId: setup.merchant.id,
          branchId: setup.branchId,
          productId: setup.productIds[2],
          delta: -1,
          reason: "Cambio de conteo",
          userId: setup.userId,
        }),
      ).toEqual({ ok: false, error: "insufficient_stock" });
      const input = {
        merchantId: setup.merchant.id,
        branchId: setup.branchId,
        orderId: order.id,
      };
      expect(await acceptReviewedMenuOrder(tx as never, input)).toEqual({
        ok: false,
        error: "stock",
      });
      await adjustOfferStock(tx as never, {
        merchantId: setup.merchant.id,
        branchId: setup.branchId,
        productId: setup.productIds[0],
        delta: 1,
        reason: "Reposición",
        userId: setup.userId,
      });
      expect(await acceptReviewedMenuOrder(tx as never, input)).toEqual({
        ok: true,
      });
      expect(
        await updateBranchOffer(
          tx as never,
          setup.merchant.id,
          setup.productIds[0],
          setup.branchId,
          { ...offer, trackStock: false },
        ),
      ).toEqual({ ok: false, error: "stock_in_orders" });
      expect(await cancelMenuOrder(tx as never, input)).toEqual({ ok: true });
      const [tracked] = await tx
        .select()
        .from(branchOffers)
        .where(eq(branchOffers.productId, setup.productIds[0]));
      const [untracked] = await tx
        .select()
        .from(branchOffers)
        .where(eq(branchOffers.productId, setup.productIds[2]));
      expect(tracked.quantityOnHand).toBe(1);
      expect(untracked.quantityOnHand).toBe(1);
    }));

  it("permite consultar abonos antiguos después de los primeros 50", () =>
    withRollback(db, async (tx) => {
      const setup = await publishedMenu(tx);
      const order = await createManualMenuOrder(tx as never, {
        merchantId: setup.merchant.id,
        branchId: setup.branchId,
        idempotencyKey: randomUUID(),
        whatsapp: "5512345678",
        customerName: "Ana",
        lines: [threeLines(setup.productIds)[0]],
        paymentMethod: "cash",
        deliveryMethod: "pickup",
        deliveryAddress: null,
      });
      if (!order.ok) throw new Error("pedido");
      await tx.insert(menuManualPayments).values(
        Array.from({ length: 51 }, (_, index) => ({
          saleOrderId: order.id,
          amountCents: 1,
          method: "cash",
          idempotencyKey: randomUUID(),
          createdAt: new Date(Date.UTC(2026, 0, 1, 0, 0, index)),
        })),
      );
      const first = await listRecentManualPayments(
        { db: tx as never },
        setup.merchant.id,
        setup.branchId,
        1,
      );
      const second = await listRecentManualPayments(
        { db: tx as never },
        setup.merchant.id,
        setup.branchId,
        2,
      );
      expect(first.payments).toHaveLength(50);
      expect(first.hasNext).toBe(true);
      expect(first.total).toBe(51);
      expect(second.payments).toHaveLength(1);
      expect(second.hasNext).toBe(false);
      expect(second.total).toBe(51);
      expect(
        first.payments.some((item) => item.id === second.payments[0].id),
      ).toBe(false);
      const other = await insertMerchant(tx);
      expect(
        (await listRecentManualPayments({ db: tx as never }, other.id))
          .payments,
      ).toHaveLength(0);
    }));
  it("registra, abona y confirma un pedido manual con entrega", () =>
    withRollback(db, async (tx) => {
      const setup = await publishedMenu(tx);
      const input = {
        merchantId: setup.merchant.id,
        branchId: setup.branchId,
        idempotencyKey: randomUUID(),
        whatsapp: "5512345678",
        customerName: "Ana",
        lines: threeLines(setup.productIds),
        paymentMethod: "transfer" as const,
        deliveryMethod: "delivery" as const,
        deliveryAddress: "Calle 42",
      };
      const order = await createManualMenuOrder(tx as never, input);
      expect(order.ok).toBe(true);
      if (!order.ok || !order.accessToken) throw new Error("order failed");
      const replay = await createManualMenuOrder(tx as never, input);
      expect(replay.ok && replay.id).toBe(order.id);
      expect(
        await createManualMenuOrder(tx as never, {
          ...input,
          customerName: "Otra",
        }),
      ).toEqual({ ok: false, error: "idempotency_conflict" });
      expect(
        (await listKitchen(tx as never, setup.merchant.id, setup.branchId))[0]
          ?.customerName,
      ).toBe("Ana");
      const { createMockPeyAdapter } = await import("@/adapters/pey/mock");
      expect(
        await checkoutRegisterSale(
          { db: tx as never, pey: createMockPeyAdapter() },
          {
            merchantId: input.merchantId,
            branchId: input.branchId,
            idempotencyKey: input.idempotencyKey,
            whatsapp: input.whatsapp,
            lines: input.lines,
            mode: "menu",
          },
        ),
      ).toEqual({ ok: false, error: "idempotency_conflict" });
      expect(
        (await listKitchen(tx as never, setup.merchant.id, setup.branchId))[0]
          ?.fulfillment,
      ).toBe("pending");
      const payment = {
        userId: setup.userId,
        merchantId: setup.merchant.id,
        branchId: setup.branchId,
        orderId: order.id,
        idempotencyKey: randomUUID(),
        amountCents: 1500,
        method: "transfer" as const,
      };
      expect(await recordManualMenuPayment(tx as never, payment)).toEqual({
        ok: true,
        balanceCents: 1500,
      });
      expect(
        await recordManualMenuPayment(tx as never, {
          ...payment,
          idempotencyKey: randomUUID(),
          amountCents: 1501,
        }),
      ).toEqual({ ok: false, error: "invalid" });
      expect(await recordManualMenuPayment(tx as never, payment)).toEqual({
        ok: true,
        balanceCents: 1500,
      });
      expect(
        (await getTrackedOrder(tx as never, order.accessToken))?.receivedCents,
      ).toBe(1500);
      expect(
        await acceptReviewedMenuOrder(tx as never, {
          merchantId: setup.merchant.id,
          branchId: setup.branchId,
          orderId: order.id,
        }),
      ).toEqual({ ok: true });
      expect(
        (await listKitchen(tx as never, setup.merchant.id, setup.branchId))[0]
          ?.fulfillment,
      ).toBe("confirmed");
      const [afterConfirm] = await tx
        .select()
        .from(branchOffers)
        .where(eq(branchOffers.productId, setup.productIds[2]));
      expect(afterConfirm.quantityOnHand).toBe(0);
      expect(
        await cancelMenuOrder(tx as never, {
          merchantId: setup.merchant.id,
          branchId: setup.branchId,
          orderId: order.id,
        }),
      ).toEqual({ ok: true });
      const [afterCancel] = await tx
        .select()
        .from(branchOffers)
        .where(eq(branchOffers.productId, setup.productIds[2]));
      expect(afterCancel.quantityOnHand).toBe(1);
      expect(
        (await getTrackedOrder(tx as never, order.accessToken))?.cancelledAt,
      ).toBeTruthy();
      expect(
        await recordManualMenuPayment(tx as never, {
          ...payment,
          idempotencyKey: randomUUID(),
          amountCents: 100,
        }),
      ).toEqual({ ok: false, error: "not_found" });
    }));
  it("rechaza reutilizar una clave de pedido con productos distintos", () =>
    withRollback(db, async (tx) => {
      const setup = await publishedMenu(tx);
      const { createMockPeyAdapter } = await import("@/adapters/pey/mock");
      const pey = createMockPeyAdapter();
      const input = {
        merchantId: setup.merchant.id,
        branchId: setup.branchId,
        idempotencyKey: randomUUID(),
        mode: "menu" as const,
        whatsapp: "5512345678",
        customerName: "Ana",
        lines: threeLines(setup.productIds),
      };
      const first = await checkoutRegisterSale({ db: tx as never, pey }, input);
      expect(first.ok).toBe(true);
      const same = await checkoutRegisterSale({ db: tx as never, pey }, input);
      expect(same.ok && same.replayed).toBe(true);
      expect(
        await checkoutRegisterSale(
          { db: tx as never, pey },
          { ...input, customerName: "Otra" },
        ),
      ).toEqual({ ok: false, error: "idempotency_conflict" });
      const changed = await checkoutRegisterSale(
        { db: tx as never, pey },
        { ...input, lines: input.lines.slice(0, 1) },
      );
      expect(changed).toEqual({ ok: false, error: "idempotency_conflict" });
    }));
  it("un CoDi creado sin apartado durante la versión intermedia queda en revisión si no hay stock", () =>
    withRollback(db, async (tx) => {
      const setup = await publishedMenu(tx);
      const pey = createRealPeyAdapter({
        apiKey: "pey-test",
        fetch: async () =>
          new Response(
            JSON.stringify({
              id: "link_no_stock",
              url: "https://app.mipey.mx/payment-link/link_no_stock",
            }),
            { status: 200 },
          ),
      });
      const sold = await checkoutRegisterSale(
        { db: tx as never, pey },
        {
          merchantId: setup.merchant.id,
          branchId: setup.branchId,
          idempotencyKey: randomUUID(),
          lines: [
            {
              productId: setup.productIds[2],
              quantity: 1,
              unitPriceCents: 1000,
            },
          ],
          mode: "menu",
          whatsapp: "5512345678",
          customerName: "Ana",
          appUrl: "https://cobravoz.test",
        },
      );
      if (!sold.ok || !sold.accessToken) throw new Error("checkout failed");
      await releaseHeldReservation(tx as never, sold.charge.id);
      await tx
        .update(saleOrders)
        .set({ reservationStatus: "none", reservationExpiresAt: null })
        .where(eq(saleOrders.chargeId, sold.charge.id));
      await tx
        .update(branchOffers)
        .set({ quantityOnHand: 0 })
        .where(eq(branchOffers.productId, setup.productIds[2]));
      const [link] = await tx
        .select()
        .from(paymentLinks)
        .where(eq(paymentLinks.chargeId, sold.charge.id));
      const result = await recordPeyPayment(
        { db: tx as never },
        "wh-no-stock",
        {
          kind: "link",
          paymentLinkId: link.peyPaymentLinkId,
          settles: true,
          transactionId: "tx-no-stock",
          amountCents: 1,
          baseCents: 1,
          paidAt: new Date(),
          chargeId: sold.charge.id,
        },
      );
      expect(result.outcome).toBe("paid");
      expect(
        (await getTrackedOrder(tx as never, sold.accessToken))?.fulfillment,
      ).toBe("pending");
      const cards = await listKitchen(
        tx as never,
        setup.merchant.id,
        setup.branchId,
      );
      expect(cards).toHaveLength(1);
      expect(cards[0]).toMatchObject({
        fulfillment: "pending",
        paymentConfirmed: true,
      });
      expect(
        await acceptReviewedMenuOrder(tx as never, {
          merchantId: setup.merchant.id,
          branchId: setup.branchId,
          orderId: cards[0].id,
        }),
      ).toEqual({ ok: false, error: "stock" });
    }));
  it("guarda $30.00, Pey recibe $0.01 y un webhook deja una sola comanda", () =>
    withRollback(db, async (tx) => {
      const setup = await publishedMenu(tx);
      const calls: string[] = [];
      const pey = createRealPeyAdapter({
        apiKey: "pey-test",
        fetch: async (_url, init) => {
          calls.push(String(init?.body ?? ""));
          return new Response(
            JSON.stringify({
              id: "link_menu_1",
              url: "https://app.mipey.mx/payment-link/link_menu_1",
            }),
            { status: 200, headers: { "content-type": "application/json" } },
          );
        },
      });
      const sold = await checkoutRegisterSale(
        { db: tx as never, pey },
        {
          merchantId: setup.merchant.id,
          branchId: setup.branchId,
          idempotencyKey: randomUUID(),
          lines: threeLines(setup.productIds),
          mode: "menu",
          whatsapp: "55 1234-5678",
          customerName: "Ana",
          appUrl: "https://cobravoz.test",
        },
      );
      expect(sold.ok).toBe(true);
      if (!sold.ok) return;
      expect(sold.totalCents).toBe(3000);
      expect(sold.charge.amountCents).toBe(3000);
      expect(sold.accessToken).toMatch(/^[0-9a-f]{32}$/);
      const [beforePayment] = await tx
        .select()
        .from(branchOffers)
        .where(eq(branchOffers.productId, setup.productIds[2]));
      expect(beforePayment.quantityReserved).toBe(1);
      expect(beforePayment.quantityOnHand).toBe(1);
      const body = JSON.parse(calls[0]) as {
        amount: number;
        successUrl: string;
      };
      expect(body.amount).toBe(0.01);
      expect(body.successUrl).toBe(
        `https://cobravoz.test/pedido/${sold.accessToken}`,
      );

      const [link] = await tx
        .select()
        .from(paymentLinks)
        .where(eq(paymentLinks.chargeId, sold.charge.id));
      const notice = {
        kind: "link" as const,
        paymentLinkId: link.peyPaymentLinkId,
        settles: true,
        transactionId: "tx-menu-1",
        amountCents: 1,
        baseCents: 1,
        paidAt: new Date("2026-12-10T18:00:00.000Z"),
        chargeId: sold.charge.id,
      };
      const paid = await recordPeyPayment(
        { db: tx as never },
        "wh_menu_1",
        notice,
      );
      expect(paid).toEqual({ outcome: "paid", duplicate: false });
      const again = await recordPeyPayment(
        { db: tx as never },
        "wh_menu_1",
        notice,
      );
      expect(again.duplicate).toBe(true);

      const orders = await tx
        .select()
        .from(saleOrders)
        .where(eq(saleOrders.merchantId, setup.merchant.id));
      expect(orders).toHaveLength(1);
      expect(orders[0]?.fulfillmentStatus).toBe("confirmed");
      const [afterPayment] = await tx
        .select()
        .from(branchOffers)
        .where(eq(branchOffers.productId, setup.productIds[2]));
      expect(afterPayment.quantityOnHand).toBe(0);
      expect(orders[0]?.totalCents).toBe(3000);
      expect(orders[0]?.customerWhatsapp).toBe("5512345678");

      const photoKey = productPhotoKey(setup.merchant.id, setup.productIds[0]);
      await setProductPhoto(
        tx as never,
        setup.merchant.id,
        setup.productIds[0],
        photoKey,
      );
      const tracked = await getTrackedOrder(tx as never, sold.accessToken!);
      expect(tracked?.lines[0].photoUrl).toBe(
        `/api/m/${setup.publicCode}/foto/${setup.productIds[0]}`,
      );
      expect(tracked?.lines[1].photoUrl).toBeNull();
      expect(JSON.stringify(tracked)).not.toContain(photoKey);
      expect(
        await publicPhotoKey(
          tx as never,
          setup.publicCode,
          setup.productIds[0],
        ),
      ).toBe(photoKey);
      await updateBranchOffer(
        tx as never,
        setup.merchant.id,
        setup.productIds[0],
        setup.branchId,
        {
          availability: "available",
          priceCentsOverride: null,
          trackStock: false,
          visiblePublicly: false,
        },
      );
      expect(
        await publicPhotoKey(
          tx as never,
          setup.publicCode,
          setup.productIds[0],
        ),
      ).toBeNull();
      await updateBranchOffer(
        tx as never,
        setup.merchant.id,
        setup.productIds[0],
        setup.branchId,
        {
          availability: "available",
          priceCentsOverride: null,
          trackStock: false,
          visiblePublicly: true,
        },
      );
      expect(tracked?.reference).toBe(sold.charge.reference);
      expect(tracked?.totalCents).toBe(3000);
      expect(tracked?.receivedCents).toBe(1);
      expect(tracked?.fulfillment).toBe("confirmed");
      expect(tracked?.businessWhatsapp).toBe("5511111111");
      expect(tracked?.paymentStatus).toBe("paid");
      const detail = await getMovementDetail(
        { db: tx as never },
        setup.merchant.id,
        sold.charge.id,
      );
      expect(detail?.requestedCents).toBe(3000);
      expect(detail?.receivedCents).toBe(1);
      expect(detail?.sale).toMatchObject({
        originLabel: "Menú",
        totalCents: 3000,
      });

      const board = await listKitchen(
        tx as never,
        setup.merchant.id,
        setup.branchId,
      );
      expect(board).toHaveLength(1);
      expect(board[0]?.paymentConfirmed).toBe(true);

      const preparing = await advanceKitchenOrder(tx as never, {
        merchantId: setup.merchant.id,
        branchId: setup.branchId,
        orderId: orders[0].id,
        step: "ready",
      });
      expect(preparing.ok).toBe(true);
      const ready = await getTrackedOrder(tx as never, sold.accessToken!);
      expect(ready?.fulfillment).toBe("ready");
      expect(ready?.paymentStatus).toBe("paid");
      const delivered = await advanceKitchenOrder(tx as never, {
        merchantId: setup.merchant.id,
        branchId: setup.branchId,
        orderId: orders[0].id,
        step: "delivered",
      });
      expect(delivered.ok).toBe(true);
      expect(
        (await getTrackedOrder(tx as never, sold.accessToken!))?.fulfillment,
      ).toBe("delivered");
    }));

  it("no cobra si el WhatsApp es inválido o el stock ya no alcanza", () =>
    withRollback(db, async (tx) => {
      const setup = await publishedMenu(tx);
      const empty = await checkoutRegisterSale(
        {
          db: tx as never,
          pey: createRealPeyAdapter({
            apiKey: "x",
            fetch: async () => new Response(null, { status: 500 }),
          }),
        },
        {
          merchantId: setup.merchant.id,
          branchId: setup.branchId,
          idempotencyKey: randomUUID(),
          lines: threeLines(setup.productIds),
          mode: "menu",
          whatsapp: "123",
        },
      );
      expect(empty).toMatchObject({ ok: false, error: "invalid_phone" });

      const held = await checkoutRegisterSale(
        {
          db: tx as never,
          pey: createRealPeyAdapter({
            apiKey: "x",
            fetch: async () =>
              new Response(JSON.stringify({ id: "qr1", qrString: "{}" }), {
                status: 201,
              }),
          }),
        },
        {
          merchantId: setup.merchant.id,
          branchId: setup.branchId,
          idempotencyKey: randomUUID(),
          lines: [
            {
              productId: setup.productIds[2],
              quantity: 1,
              unitPriceCents: 1000,
            },
          ],
        },
      );
      expect(held.ok).toBe(true);
      const blocked = await checkoutRegisterSale(
        {
          db: tx as never,
          pey: createRealPeyAdapter({
            apiKey: "x",
            fetch: async () => new Response(null, { status: 500 }),
          }),
        },
        {
          merchantId: setup.merchant.id,
          branchId: setup.branchId,
          idempotencyKey: randomUUID(),
          lines: [
            {
              productId: setup.productIds[2],
              quantity: 1,
              unitPriceCents: 1000,
            },
          ],
          mode: "menu",
          whatsapp: "5512345678",
          customerName: "Ana",
        },
      );
      expect(blocked.ok).toBe(false);
      if (blocked.ok) return;
      expect(blocked.error).toBe("stale");
    }));

  it("un pago tardío no entra a cocina hasta que el personal confirma", () =>
    withRollback(db, async (tx) => {
      const setup = await publishedMenu(tx);
      const pey = createRealPeyAdapter({
        apiKey: "pey-test",
        fetch: async () =>
          new Response(
            JSON.stringify({
              id: "link_late",
              url: "https://app.mipey.mx/payment-link/link_late",
            }),
            { status: 200 },
          ),
      });
      const sold = await checkoutRegisterSale(
        {
          db: tx as never,
          pey,
          now: () => new Date("2026-12-10T18:00:00.000Z"),
        },
        {
          merchantId: setup.merchant.id,
          branchId: setup.branchId,
          idempotencyKey: randomUUID(),
          lines: [
            {
              productId: setup.productIds[2],
              quantity: 1,
              unitPriceCents: 1000,
            },
          ],
          mode: "menu",
          whatsapp: "5512345678",
          customerName: "Ana",
          appUrl: "https://cobravoz.test",
        },
      );
      if (!sold.ok) throw new Error(sold.error);
      await releaseHeldReservation(tx as never, sold.charge.id);
      const [unpaidOrder] = await tx
        .select({ id: saleOrders.id })
        .from(saleOrders)
        .where(eq(saleOrders.chargeId, sold.charge.id));
      expect(
        await acceptReviewedMenuOrder(tx as never, {
          merchantId: setup.merchant.id,
          branchId: setup.branchId,
          orderId: unpaidOrder.id,
        }),
      ).toEqual({ ok: false, error: "not_found" });
      const [link] = await tx
        .select()
        .from(paymentLinks)
        .where(eq(paymentLinks.chargeId, sold.charge.id));
      const paid = await recordPeyPayment({ db: tx as never }, "wh_late", {
        kind: "link",
        paymentLinkId: link.peyPaymentLinkId,
        settles: true,
        transactionId: "tx-late",
        amountCents: 1,
        baseCents: 1,
        paidAt: new Date("2026-12-10T18:20:00.000Z"),
        chargeId: sold.charge.id,
      });
      expect(paid.outcome).toBe("incident");
      expect(
        (await getTrackedOrder(tx as never, sold.accessToken!))?.fulfillment,
      ).toBe("pending");
      const pending = await listKitchen(
        tx as never,
        setup.merchant.id,
        setup.branchId,
      );
      expect(pending).toHaveLength(1);
      expect(pending[0]).toMatchObject({
        fulfillment: "pending",
        paymentConfirmed: false,
      });

      const [order] = await tx
        .select({ id: saleOrders.id })
        .from(saleOrders)
        .where(eq(saleOrders.chargeId, sold.charge.id));
      const accepted = await acceptReviewedMenuOrder(tx as never, {
        merchantId: setup.merchant.id,
        branchId: setup.branchId,
        orderId: order.id,
      });
      expect(accepted.ok).toBe(true);
      expect(
        await listKitchen(tx as never, setup.merchant.id, setup.branchId),
      ).toHaveLength(1);
      const [consumed] = await tx
        .select()
        .from(branchOffers)
        .where(eq(branchOffers.productId, setup.productIds[2]));
      expect(consumed.quantityOnHand).toBe(0);
      expect(
        await cancelMenuOrder(tx as never, {
          merchantId: setup.merchant.id,
          branchId: setup.branchId,
          orderId: order.id,
        }),
      ).toEqual({ ok: true });
      const [restored] = await tx
        .select()
        .from(branchOffers)
        .where(eq(branchOffers.productId, setup.productIds[2]));
      expect(restored.quantityOnHand).toBe(1);
    }));

  it("pausar pedidos deja el menú visible y la comanda se puede entregar", () =>
    withRollback(db, async (tx) => {
      const setup = await publishedMenu(tx);
      const pey = createRealPeyAdapter({
        apiKey: "pey-test",
        fetch: async () =>
          new Response(
            JSON.stringify({
              id: "link_pause",
              url: "https://app.mipey.mx/payment-link/link_pause",
            }),
            { status: 200 },
          ),
      });
      const sold = await checkoutRegisterSale(
        { db: tx as never, pey },
        {
          merchantId: setup.merchant.id,
          branchId: setup.branchId,
          idempotencyKey: randomUUID(),
          lines: threeLines(setup.productIds).slice(0, 2),
          mode: "menu",
          whatsapp: "5512345678",
          customerName: "Ana",
          appUrl: "https://cobravoz.test",
        },
      );
      if (!sold.ok) throw new Error(sold.error);
      const [link] = await tx
        .select()
        .from(paymentLinks)
        .where(eq(paymentLinks.chargeId, sold.charge.id));
      await recordPeyPayment({ db: tx as never }, "wh_pause", {
        kind: "link",
        paymentLinkId: link.peyPaymentLinkId,
        settles: true,
        transactionId: "tx-pause",
        amountCents: 1,
        baseCents: 1,
        paidAt: new Date(),
        chargeId: sold.charge.id,
      });
      await saveBranchPublication(
        tx as never,
        setup.merchant.id,
        setup.branchId,
        {
          address: "Calle Centro 1",
          whatsappPhone: "",
          published: true,
          ordersPaused: true,
        },
      );
      const { getPublicMenu } = await import("./service");
      const menu = await getPublicMenu(tx as never, setup.publicCode);
      expect(menu.kind).toBe("open");
      if (menu.kind !== "open") return;
      expect(menu.branch.ordersPaused).toBe(true);
      expect(menu.offers.length).toBeGreaterThan(0);

      const blocked = await checkoutRegisterSale(
        { db: tx as never, pey },
        {
          merchantId: setup.merchant.id,
          branchId: setup.branchId,
          idempotencyKey: randomUUID(),
          lines: threeLines(setup.productIds).slice(0, 2),
          mode: "menu",
          whatsapp: "5512345678",
          customerName: "Ana",
          appUrl: "https://cobravoz.test",
        },
      );
      expect(blocked).toMatchObject({ ok: false, error: "paused" });
      const board = await listKitchen(
        tx as never,
        setup.merchant.id,
        setup.branchId,
      );
      const done = await advanceKitchenOrder(tx as never, {
        merchantId: setup.merchant.id,
        branchId: setup.branchId,
        orderId: board[0].id,
        step: "ready",
      });
      expect(done.ok).toBe(true);
    }));

  it("la entrega de ayer sale de la cola y la de hoy se queda", () =>
    withRollback(db, async (tx) => {
      const setup = await publishedMenu(tx);
      const pey = createRealPeyAdapter({
        apiKey: "pey-test",
        fetch: async () =>
          new Response(
            JSON.stringify({
              id: "link_menu_day",
              url: "https://app.mipey.mx/payment-link/link_menu_day",
            }),
            { status: 200, headers: { "content-type": "application/json" } },
          ),
      });
      const sold = await checkoutRegisterSale(
        { db: tx as never, pey },
        {
          merchantId: setup.merchant.id,
          branchId: setup.branchId,
          idempotencyKey: randomUUID(),
          lines: threeLines(setup.productIds).slice(0, 1),
          mode: "menu",
          whatsapp: "5512345678",
          customerName: "Ana",
          appUrl: "https://cobravoz.test",
        },
      );
      if (!sold.ok) throw new Error(sold.error);
      const [link] = await tx
        .select()
        .from(paymentLinks)
        .where(eq(paymentLinks.chargeId, sold.charge.id));
      await recordPeyPayment({ db: tx as never }, "wh_menu_day", {
        kind: "link",
        paymentLinkId: link.peyPaymentLinkId,
        settles: true,
        transactionId: "tx-menu-day",
        amountCents: 1,
        baseCents: 1,
        paidAt: new Date("2026-12-11T18:00:00.000Z"),
        chargeId: sold.charge.id,
      });
      const [order] = await tx
        .select({ id: saleOrders.id })
        .from(saleOrders)
        .where(eq(saleOrders.chargeId, sold.charge.id));
      const yesterday = new Date("2026-12-11T18:00:00.000Z");
      const today = new Date("2026-12-12T18:00:00.000Z");
      await tx
        .update(saleOrders)
        .set({ confirmedAt: yesterday })
        .where(eq(saleOrders.id, order.id));

      const stillOpen = await listKitchen(
        tx as never,
        setup.merchant.id,
        setup.branchId,
        today,
      );
      expect(stillOpen.map((card) => card.id)).toEqual([order.id]);

      const ready = await advanceKitchenOrder(tx as never, {
        merchantId: setup.merchant.id,
        branchId: setup.branchId,
        orderId: order.id,
        step: "ready",
        now: yesterday,
      });
      expect(ready.ok).toBe(true);
      const delivered = await advanceKitchenOrder(tx as never, {
        merchantId: setup.merchant.id,
        branchId: setup.branchId,
        orderId: order.id,
        step: "delivered",
        now: yesterday,
      });
      expect(delivered.ok).toBe(true);
      expect(
        await listKitchen(
          tx as never,
          setup.merchant.id,
          setup.branchId,
          today,
        ),
      ).toEqual([]);

      await tx
        .update(saleOrders)
        .set({ deliveredAt: today })
        .where(eq(saleOrders.id, order.id));
      const deliveredToday = await listKitchen(
        tx as never,
        setup.merchant.id,
        setup.branchId,
        today,
      );
      expect(deliveredToday.map((card) => card.id)).toEqual([order.id]);
      expect(deliveredToday[0]?.fulfillment).toBe("delivered");
    }));
});

/**
 * Las pruebas de concurrencia necesitan transacciones reales en paralelo, así
 * que no pueden vivir dentro de `withRollback`: crean su comercio y lo borran
 * al final, como ya hace `register.db.test.ts`.
 */
describe("pedido del menú en paralelo", () => {
  it("solo aparta la última unidad para uno de dos pedidos simultáneos", async () => {
    const merchant = await insertMerchant(db as never);
    try {
      const setup = await menuForMerchant(merchant.id);
      const input = {
        merchantId: merchant.id,
        branchId: setup.branchId,
        whatsapp: "5512345678",
        customerName: "Ana",
        lines: [
          { productId: setup.trackedId, quantity: 1, unitPriceCents: 1000 },
        ],
        paymentMethod: "cash" as const,
        deliveryMethod: "pickup" as const,
        deliveryAddress: null,
      };
      const results = await Promise.all([
        createManualMenuOrder(db, { ...input, idempotencyKey: randomUUID() }),
        createManualMenuOrder(db, { ...input, idempotencyKey: randomUUID() }),
      ]);
      expect(results.filter((result) => result.ok)).toHaveLength(1);
      const [offer] = await db
        .select()
        .from(branchOffers)
        .where(eq(branchOffers.productId, setup.trackedId));
      expect(offer.quantityReserved).toBe(1);
      expect(offer.quantityOnHand).toBe(1);
    } finally {
      await removeMenuMerchant(merchant.id);
    }
  });
  it("confirmar y cancelar a la vez deja un solo desenlace", async () => {
    const merchant = await insertMerchant(db as never);
    try {
      const setup = await menuForMerchant(merchant.id);
      const order = await createManualMenuOrder(db, {
        merchantId: merchant.id,
        branchId: setup.branchId,
        idempotencyKey: randomUUID(),
        whatsapp: "5512345678",
        customerName: "Ana",
        lines: [
          { productId: setup.trackedId, quantity: 1, unitPriceCents: 1000 },
        ],
        paymentMethod: "cash",
        deliveryMethod: "pickup",
        deliveryAddress: null,
      });
      if (!order.ok) throw new Error(order.error);
      const input = {
        merchantId: merchant.id,
        branchId: setup.branchId,
        orderId: order.id,
      };
      const [accepted, cancelled] = await Promise.all([
        acceptReviewedMenuOrder(db, input),
        cancelMenuOrder(db, input),
      ]);

      const [row] = await db
        .select()
        .from(saleOrders)
        .where(eq(saleOrders.id, order.id));
      const [offer] = await db
        .select()
        .from(branchOffers)
        .where(eq(branchOffers.productId, setup.trackedId));

      // Cualquiera de los dos puede ganar, pero nunca los dos: si se canceló
      // después de confirmar, las unidades vuelven; si no se confirmó, no se
      // descontaron y tampoco hay que devolverlas.
      expect(row.cancelledAt != null).toBe(cancelled.ok);
      expect(accepted.ok || cancelled.ok).toBe(true);
      expect(offer.quantityReserved).toBe(0);
      expect(offer.quantityOnHand).toBe(row.cancelledAt ? 1 : 0);
    } finally {
      await removeMenuMerchant(merchant.id);
    }
  });

  it("dos confirmaciones a la vez descuentan las unidades una sola vez", async () => {
    const merchant = await insertMerchant(db as never);
    try {
      const setup = await menuForMerchant(merchant.id);
      const order = await createManualMenuOrder(db, {
        merchantId: merchant.id,
        branchId: setup.branchId,
        idempotencyKey: randomUUID(),
        whatsapp: "5512345678",
        customerName: "Ana",
        lines: [
          { productId: setup.trackedId, quantity: 1, unitPriceCents: 1000 },
        ],
        paymentMethod: "cash",
        deliveryMethod: "pickup",
        deliveryAddress: null,
      });
      if (!order.ok) throw new Error(order.error);
      const input = {
        merchantId: merchant.id,
        branchId: setup.branchId,
        orderId: order.id,
      };
      const results = await Promise.all([
        acceptReviewedMenuOrder(db, input),
        acceptReviewedMenuOrder(db, input),
        acceptReviewedMenuOrder(db, input),
      ]);
      expect(results.filter((result) => result.ok)).toHaveLength(1);
      const [offer] = await db
        .select()
        .from(branchOffers)
        .where(eq(branchOffers.productId, setup.trackedId));
      expect(offer.quantityOnHand).toBe(0);
      expect(offer.quantityReserved).toBe(0);
    } finally {
      await removeMenuMerchant(merchant.id);
    }
  });

  it("registrar el mismo abono a la vez deja una sola fila", async () => {
    const merchant = await insertMerchant(db as never);
    try {
      const setup = await menuForMerchant(merchant.id);
      const order = await createManualMenuOrder(db, {
        merchantId: merchant.id,
        branchId: setup.branchId,
        idempotencyKey: randomUUID(),
        whatsapp: "5512345678",
        customerName: "Ana",
        lines: [
          { productId: setup.plainId, quantity: 1, unitPriceCents: 1000 },
        ],
        paymentMethod: "cash",
        deliveryMethod: "pickup",
        deliveryAddress: null,
      });
      if (!order.ok) throw new Error(order.error);
      const payment = {
        merchantId: merchant.id,
        branchId: setup.branchId,
        userId: setup.userId,
        orderId: order.id,
        idempotencyKey: randomUUID(),
        amountCents: 1000,
        method: "cash" as const,
      };
      const results = await Promise.all([
        recordManualMenuPayment(db, payment),
        recordManualMenuPayment(db, payment),
        recordManualMenuPayment(db, payment),
      ]);
      expect(results.every((result) => result.ok)).toBe(true);
      expect(results.map((result) => result.ok && result.balanceCents)).toEqual(
        [0, 0, 0],
      );
      const rows = await db
        .select()
        .from(menuManualPayments)
        .where(eq(menuManualPayments.saleOrderId, order.id));
      expect(rows).toHaveLength(1);
    } finally {
      await removeMenuMerchant(merchant.id);
    }
  });

  it("un abono y una cancelación a la vez no dejan pagos huérfanos", async () => {
    const merchant = await insertMerchant(db as never);
    try {
      const setup = await menuForMerchant(merchant.id);
      const order = await createManualMenuOrder(db, {
        merchantId: merchant.id,
        branchId: setup.branchId,
        idempotencyKey: randomUUID(),
        whatsapp: "5512345678",
        customerName: "Ana",
        lines: [
          { productId: setup.plainId, quantity: 1, unitPriceCents: 1000 },
        ],
        paymentMethod: "cash",
        deliveryMethod: "pickup",
        deliveryAddress: null,
      });
      if (!order.ok) throw new Error(order.error);
      const [paid, cancelled] = await Promise.all([
        recordManualMenuPayment(db, {
          merchantId: merchant.id,
          branchId: setup.branchId,
          userId: setup.userId,
          orderId: order.id,
          idempotencyKey: randomUUID(),
          amountCents: 1000,
          method: "cash",
        }),
        cancelMenuOrder(db, {
          merchantId: merchant.id,
          branchId: setup.branchId,
          orderId: order.id,
        }),
      ]);
      const rows = await db
        .select()
        .from(menuManualPayments)
        .where(eq(menuManualPayments.saleOrderId, order.id));
      // Si la cancelación gana el bloqueo, el abono ya no encuentra el pedido
      // abierto y no se guarda. Si el abono gana, queda registrado y la
      // cancelación lo deja para que se acuerde la devolución.
      expect(cancelled.ok).toBe(true);
      expect(rows).toHaveLength(paid.ok ? 1 : 0);
    } finally {
      await removeMenuMerchant(merchant.id);
    }
  });
});

/** Comercio con menú publicado y dos productos: uno con conteo y otro sin él. */
async function menuForMerchant(merchantId: string) {
  const userId = await insertAuthUser(db as never);
  const [branch] = await db
    .select({ id: branches.id })
    .from(branches)
    .where(eq(branches.merchantId, merchantId));
  const ids: Record<"tracked" | "plain", string> = {
    tracked: "",
    plain: "",
  };
  for (const [key, name] of [
    ["tracked", "Guacamole"],
    ["plain", "Taco"],
  ] as const) {
    const created = await createProduct(db, merchantId, {
      name,
      category: "Tacos",
      description: null,
      basePriceCents: 1000,
      kind: "item",
    });
    if (!created.ok) throw new Error(created.error);
    await assignProductToBranch(db, merchantId, created.productId, branch.id);
    await updateBranchOffer(db, merchantId, created.productId, branch.id, {
      availability: "available",
      priceCentsOverride: null,
      trackStock: key === "tracked",
      visiblePublicly: true,
    });
    ids[key] = created.productId;
  }
  await adjustOfferStock(db, {
    merchantId,
    productId: ids.tracked,
    branchId: branch.id,
    delta: 1,
    reason: "Inicio",
    userId,
  });
  await saveBranchPublication(db, merchantId, branch.id, {
    address: "Calle Centro 1",
    whatsappPhone: "",
    published: true,
    ordersPaused: false,
  });
  await db
    .update(merchants)
    .set({ whatsappPhone: "5511111111" })
    .where(eq(merchants.id, merchantId));
  return {
    branchId: branch.id,
    trackedId: ids.tracked,
    plainId: ids.plain,
    userId,
  };
}

async function removeMenuMerchant(merchantId: string) {
  const orders = await db
    .select({ id: saleOrders.id })
    .from(saleOrders)
    .where(eq(saleOrders.merchantId, merchantId));
  const orderIds = orders.map((order) => order.id);
  if (orderIds.length > 0) {
    await db
      .delete(menuManualPayments)
      .where(inArray(menuManualPayments.saleOrderId, orderIds));
    await db.delete(saleLines).where(inArray(saleLines.saleOrderId, orderIds));
  }
  await db.delete(saleOrders).where(eq(saleOrders.merchantId, merchantId));
  await db
    .delete(stockAdjustments)
    .where(eq(stockAdjustments.merchantId, merchantId));
  await db.delete(branchOffers).where(eq(branchOffers.merchantId, merchantId));
  await db.delete(products).where(eq(products.merchantId, merchantId));
  await db
    .delete(productCategories)
    .where(eq(productCategories.merchantId, merchantId));
  await db.delete(branches).where(eq(branches.merchantId, merchantId));
  await db.delete(merchants).where(eq(merchants.id, merchantId));
}
