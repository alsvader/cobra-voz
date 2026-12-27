import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { createRealPeyAdapter } from "@/adapters/pey/real";
import {
  branches,
  merchants,
  paymentLinks,
  saleOrders,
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
import { getMovementDetail } from "@/modules/sales/service";
import { releaseHeldReservation } from "@/modules/register/reservation";
import {
  acceptReviewedMenuOrder,
  advanceKitchenOrder,
  listKitchen,
} from "./kitchen";
import { publicPhotoKey, saveBranchPublication } from "./service";
import { getTrackedOrder } from "./tracking";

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
        lines: threeLines(setup.productIds),
      };
      const first = await checkoutRegisterSale({ db: tx as never, pey }, input);
      expect(first.ok).toBe(true);
      const same = await checkoutRegisterSale({ db: tx as never, pey }, input);
      expect(same.ok && same.replayed).toBe(true);
      const changed = await checkoutRegisterSale(
        { db: tx as never, pey },
        { ...input, lines: input.lines.slice(0, 1) },
      );
      expect(changed).toEqual({ ok: false, error: "idempotency_conflict" });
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
          appUrl: "https://cobravoz.test",
        },
      );
      expect(sold.ok).toBe(true);
      if (!sold.ok) return;
      expect(sold.totalCents).toBe(3000);
      expect(sold.charge.amountCents).toBe(3000);
      expect(sold.accessToken).toMatch(/^[0-9a-f]{32}$/);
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
          appUrl: "https://cobravoz.test",
        },
      );
      if (!sold.ok) throw new Error(sold.error);
      await releaseHeldReservation(tx as never, sold.charge.id);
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
      expect(
        await listKitchen(tx as never, setup.merchant.id, setup.branchId),
      ).toHaveLength(0);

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
