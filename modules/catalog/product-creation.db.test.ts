import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { and, eq, sql } from "drizzle-orm";
import {
  branchOffers,
  branches,
  merchants,
  productCategories,
  productCreationRequests,
  saleLines,
  saleOrders,
  products,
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
  createProductWithBranches,
  createProduct,
  getProduct,
  listProductsForBranch,
} from "./service";
import { createManualMenuOrder } from "@/modules/menu/manual-checkout";
import { getPublicMenu, saveBranchPublication } from "@/modules/menu/service";

const { db, close } = createTestDb();
afterAll(close);
const input = {
  name: "Paquete especial",
  category: "Alimentos",
  description: "Preparado",
  basePriceCents: 1200,
  kind: "bundle" as const,
};
const assignment = (
  branchId: string,
  quantityOnHand: number | null,
  visiblePublicly = false,
) => ({
  branchId,
  trackStock: quantityOnHand !== null,
  quantityOnHand,
  visiblePublicly,
});

describe("alta unificada", () => {
  it("crea una identidad, ofertas mixtas, visibilidad selectiva e historial positivo", () =>
    withRollback(db, async (tx) => {
      const merchant = await insertMerchant(tx);
      const userId = await insertAuthUser(tx);
      const [principal] = await tx
        .select()
        .from(branches)
        .where(eq(branches.merchantId, merchant.id));
      const [second] = await tx
        .insert(branches)
        .values({ merchantId: merchant.id, name: "Norte" })
        .returning();
      const [third] = await tx
        .insert(branches)
        .values({ merchantId: merchant.id, name: "Sur" })
        .returning();
      const key = randomUUID();
      const offers = [
        assignment(principal.id, 12, true),
        assignment(second.id, null),
        assignment(third.id, 0),
      ];
      const result = await createProductWithBranches(
        tx as never,
        merchant.id,
        userId,
        key,
        input,
        offers,
      );
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      const detail = await getProduct(
        tx as never,
        merchant.id,
        result.productId,
      );
      expect(detail?.kind).toBe("bundle");
      expect(
        detail?.offers
          .map((o) => [
            o.branchId,
            o.quantityOnHand,
            o.quantityReserved,
            o.visiblePublicly,
          ])
          .sort(),
      ).toEqual(
        [
          [principal.id, 12, 0, true],
          [second.id, null, 0, false],
          [third.id, 0, 0, false],
        ].sort(),
      );
      expect(
        (
          await listProductsForBranch(tx as never, merchant.id, second.id, {
            stock: "sin_conteo",
          })
        ).products.map((p) => p.id),
      ).toEqual([result.productId]);
      expect(
        (
          await listProductsForBranch(tx as never, merchant.id, third.id, {
            stock: "agotado",
          })
        ).products.map((p) => p.id),
      ).toEqual([result.productId]);
      await tx
        .update(branchOffers)
        .set({ availability: "sold_out" })
        .where(
          and(
            eq(branchOffers.productId, result.productId),
            eq(branchOffers.branchId, principal.id),
          ),
        );
      expect(
        (
          await listProductsForBranch(tx as never, merchant.id, principal.id, {
            stock: "manual",
          })
        ).products.map((p) => p.id),
      ).toEqual([result.productId]);
      const history = await tx
        .select()
        .from(stockAdjustments)
        .where(eq(stockAdjustments.merchantId, merchant.id));
      expect(
        history.map((row) => [
          row.delta,
          row.quantityAfter,
          row.reason,
          row.userId,
        ]),
      ).toEqual([[12, 12, "Existencia inicial", userId]]);
      expect(
        await createProductWithBranches(
          tx as never,
          merchant.id,
          userId,
          key,
          input,
          offers.slice().reverse(),
        ),
      ).toEqual(result);
      expect(
        await createProductWithBranches(
          tx as never,
          merchant.id,
          userId,
          key,
          { ...input, name: "Otro producto" },
          offers,
        ),
      ).toEqual({ ok: false, error: "idempotency_conflict" });
    }));

  it("rechaza sucursales ajenas o deshabilitadas, duplicados y cantidades inválidas antes de escribir", () =>
    withRollback(db, async (tx) => {
      const merchant = await insertMerchant(tx);
      const other = await insertMerchant(tx);
      const userId = await insertAuthUser(tx);
      const [local] = await tx
        .select()
        .from(branches)
        .where(eq(branches.merchantId, merchant.id));
      const [foreign] = await tx
        .select()
        .from(branches)
        .where(eq(branches.merchantId, other.id));
      const [disabled] = await tx
        .insert(branches)
        .values({
          merchantId: merchant.id,
          name: "Cerrada",
          disabledAt: new Date(),
        })
        .returning();
      const create = (rows: ReturnType<typeof assignment>[]) =>
        createProductWithBranches(
          tx as never,
          merchant.id,
          userId,
          randomUUID(),
          input,
          rows,
        );
      expect(await create([])).toMatchObject({ error: "invalid_branches" });
      expect(
        await create([assignment(local.id, 1), assignment(local.id, 1)]),
      ).toMatchObject({ error: "invalid_branches" });
      expect(await create([assignment(foreign.id, 1)])).toMatchObject({
        error: "branch_not_found",
      });
      expect(await create([assignment(disabled.id, 1)])).toMatchObject({
        error: "branch_not_found",
      });
      for (const quantity of [-1, 1.5, 2147483648, NaN])
        expect(await create([assignment(local.id, quantity)])).toMatchObject({
          error: "invalid_initial_stock",
        });
      expect(
        await tx
          .select()
          .from(products)
          .where(eq(products.merchantId, merchant.id)),
      ).toHaveLength(0);
      expect(
        await tx
          .select()
          .from(productCategories)
          .where(eq(productCategories.merchantId, merchant.id)),
      ).toHaveLength(0);
    }));

  it("revierte categoría, producto y oferta si falla el historial", () =>
    withRollback(db, async (tx) => {
      const merchant = await insertMerchant(tx);
      const [branch] = await tx
        .select()
        .from(branches)
        .where(eq(branches.merchantId, merchant.id));
      await expect(
        createProductWithBranches(
          tx as never,
          merchant.id,
          randomUUID(),
          randomUUID(),
          input,
          [assignment(branch.id, 3)],
        ),
      ).rejects.toThrow();
      expect(
        await tx
          .select()
          .from(products)
          .where(eq(products.merchantId, merchant.id)),
      ).toHaveLength(0);
      expect(
        await tx
          .select()
          .from(productCategories)
          .where(eq(productCategories.merchantId, merchant.id)),
      ).toHaveLength(0);
      expect(
        await tx
          .select()
          .from(branchOffers)
          .where(eq(branchOffers.merchantId, merchant.id)),
      ).toHaveLength(0);
    }));

  it("lista el catálogo completo aislado por comercio y la oferta de la sucursal", () =>
    withRollback(db, async (tx) => {
      const merchant = await insertMerchant(tx);
      const other = await insertMerchant(tx);
      const userId = await insertAuthUser(tx);
      const [branch] = await tx
        .select()
        .from(branches)
        .where(eq(branches.merchantId, merchant.id));
      const assigned = await createProductWithBranches(
        tx as never,
        merchant.id,
        userId,
        randomUUID(),
        input,
        [assignment(branch.id, 5)],
      );
      const unassigned = await createProduct(tx as never, merchant.id, {
        ...input,
        name: "Sin asignar",
      });
      await createProduct(tx as never, other.id, {
        ...input,
        name: "De otro comercio",
      });
      if (!assigned.ok || !unassigned.ok) throw new Error("alta");
      await tx
        .update(branchOffers)
        .set({ quantityReserved: 2, priceCentsOverride: 1500 })
        .where(eq(branchOffers.productId, assigned.productId));
      const catalog = await listProductsForBranch(
        tx as never,
        merchant.id,
        branch.id,
      );
      expect(catalog.products.map((product) => product.id).sort()).toEqual(
        [assigned.productId, unassigned.productId].sort(),
      );
      expect(catalog.offers).toHaveLength(1);
      expect(catalog.offers[0]).toMatchObject({
        productId: assigned.productId,
        quantityOnHand: 5,
        quantityReserved: 2,
        availableUnits: 3,
        effectivePriceCents: 1500,
      });
      expect(
        (
          await listProductsForBranch(tx as never, merchant.id, branch.id, {
            stock: "sin_asignar",
          })
        ).products.map((p) => p.id),
      ).toEqual([unassigned.productId]);
      expect(
        (
          await listProductsForBranch(tx as never, merchant.id, branch.id, {
            stock: "disponible",
            query: "especial",
            category: "Alimentos",
          })
        ).products.map((p) => p.id),
      ).toEqual([assigned.productId]);
      expect(
        (
          await listProductsForBranch(tx as never, merchant.id, branch.id, {
            stock: "agotado",
          })
        ).products,
      ).toHaveLength(0);
    }));

  it("respeta publicación de sucursal y visibilidad individual en el menú", () =>
    withRollback(db, async (tx) => {
      const merchant = await insertMerchant(tx);
      const userId = await insertAuthUser(tx);
      const [first] = await tx
        .select()
        .from(branches)
        .where(eq(branches.merchantId, merchant.id));
      const [second] = await tx
        .insert(branches)
        .values({ merchantId: merchant.id, name: "Norte" })
        .returning();
      const result = await createProductWithBranches(
        tx as never,
        merchant.id,
        userId,
        randomUUID(),
        input,
        [assignment(first.id, 5, true), assignment(second.id, null, false)],
      );
      expect(result.ok).toBe(true);
      expect(
        (await getPublicMenu(tx as never, merchant.publicCode!)).kind,
      ).toBe("unavailable");
      for (const branch of [first, second])
        expect(
          (
            await saveBranchPublication(tx as never, merchant.id, branch.id, {
              address: "Calle 1",
              whatsappPhone: "",
              published: true,
              ordersPaused: false,
            })
          ).ok,
        ).toBe(true);
      const center = await getPublicMenu(
        tx as never,
        merchant.publicCode!,
        first.id,
      );
      const north = await getPublicMenu(
        tx as never,
        merchant.publicCode!,
        second.id,
      );
      if (center.kind !== "open" || north.kind !== "open")
        throw new Error("menú no publicado");
      expect(center.offers).toHaveLength(1);
      expect(center.offers[0]).toMatchObject({
        priceCents: 1200,
        availableUnits: 5,
        soldOut: false,
      });
      expect(north.offers).toHaveLength(0);
      await tx
        .update(branchOffers)
        .set({ quantityReserved: 2 })
        .where(
          and(
            eq(branchOffers.productId, result.ok ? result.productId : ""),
            eq(branchOffers.branchId, first.id),
          ),
        );
      const reserved = await getPublicMenu(
        tx as never,
        merchant.publicCode!,
        first.id,
      );
      if (reserved.kind !== "open") throw new Error("menú no publicado");
      expect(reserved.offers[0]).toMatchObject({
        availableUnits: 3,
        soldOut: false,
      });
    }));

  it("un ajuste y una reserva concurrentes no comprometen la misma unidad", async () => {
    const merchant = await insertMerchant(db as never);
    const userId = await insertAuthUser(db as never);
    try {
      const [branch] = await db
        .select()
        .from(branches)
        .where(eq(branches.merchantId, merchant.id));
      const created = await createProductWithBranches(
        db,
        merchant.id,
        userId,
        randomUUID(),
        input,
        [assignment(branch.id, 1, true)],
      );
      if (!created.ok) throw new Error(created.error);
      expect(
        (
          await saveBranchPublication(db, merchant.id, branch.id, {
            address: "Calle 1",
            whatsappPhone: "",
            published: true,
            ordersPaused: false,
          })
        ).ok,
      ).toBe(true);
      const [adjusted, order] = await Promise.all([
        adjustOfferStock(db, {
          merchantId: merchant.id,
          productId: created.productId,
          branchId: branch.id,
          delta: -1,
          reason: "Merma",
          userId,
        }),
        createManualMenuOrder(db, {
          merchantId: merchant.id,
          branchId: branch.id,
          idempotencyKey: randomUUID(),
          whatsapp: "5512345678",
          customerName: "Ana",
          lines: [
            { productId: created.productId, quantity: 1, unitPriceCents: 1200 },
          ],
          paymentMethod: "cash",
          deliveryMethod: "pickup",
          deliveryAddress: null,
        }),
      ]);
      expect([adjusted.ok, order.ok].filter(Boolean)).toHaveLength(1);
      const [offer] = await db
        .select()
        .from(branchOffers)
        .where(eq(branchOffers.productId, created.productId));
      expect(offer.quantityReserved).toBeLessThanOrEqual(offer.quantityOnHand!);
    } finally {
      const orders = await db
        .select({ id: saleOrders.id })
        .from(saleOrders)
        .where(eq(saleOrders.merchantId, merchant.id));
      for (const order of orders)
        await db.delete(saleLines).where(eq(saleLines.saleOrderId, order.id));
      await db.delete(saleOrders).where(eq(saleOrders.merchantId, merchant.id));
      await db
        .delete(productCreationRequests)
        .where(eq(productCreationRequests.merchantId, merchant.id));
      await db
        .delete(stockAdjustments)
        .where(eq(stockAdjustments.merchantId, merchant.id));
      await db
        .delete(branchOffers)
        .where(eq(branchOffers.merchantId, merchant.id));
      await db.delete(products).where(eq(products.merchantId, merchant.id));
      await db
        .delete(productCategories)
        .where(eq(productCategories.merchantId, merchant.id));
      await db.delete(branches).where(eq(branches.merchantId, merchant.id));
      await db.delete(merchants).where(eq(merchants.id, merchant.id));
      await db.execute(sql`delete from auth.users where id = ${userId}`);
    }
  });
  it("serializa reintentos simultáneos de la misma solicitud", async () => {
    const merchant = await insertMerchant(db as never);
    const userId = await insertAuthUser(db as never);
    try {
      const [branch] = await db
        .select()
        .from(branches)
        .where(eq(branches.merchantId, merchant.id));
      const key = randomUUID();
      const create = () =>
        createProductWithBranches(db, merchant.id, userId, key, input, [
          assignment(branch.id, 5),
        ]);
      const [first, second] = await Promise.all([create(), create()]);
      expect(first.ok).toBe(true);
      expect(second).toEqual(first);
      expect(
        await db
          .select()
          .from(products)
          .where(eq(products.merchantId, merchant.id)),
      ).toHaveLength(1);
      expect(
        await db
          .select()
          .from(stockAdjustments)
          .where(eq(stockAdjustments.merchantId, merchant.id)),
      ).toHaveLength(1);
    } finally {
      await db
        .delete(productCreationRequests)
        .where(eq(productCreationRequests.merchantId, merchant.id));
      await db
        .delete(stockAdjustments)
        .where(eq(stockAdjustments.merchantId, merchant.id));
      await db
        .delete(branchOffers)
        .where(eq(branchOffers.merchantId, merchant.id));
      await db.delete(products).where(eq(products.merchantId, merchant.id));
      await db
        .delete(productCategories)
        .where(eq(productCategories.merchantId, merchant.id));
      await db.delete(branches).where(eq(branches.merchantId, merchant.id));
      await db.delete(merchants).where(eq(merchants.id, merchant.id));
      await db.execute(sql`delete from auth.users where id = ${userId}`);
    }
  });
});
