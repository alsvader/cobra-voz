import { randomUUID, createHash } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { and, eq, sql } from "drizzle-orm";
import {
  branchOffers,
  branches,
  merchants,
  productCategories,
  productCreationRequests,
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
  createProductWithBranches,
  creationRequestHash,
  getProduct,
  updateProduct,
} from "./service";
import { marginOf } from "./margin";

const { db, close } = createTestDb();
afterAll(close);

const input = {
  name: "Café con costo",
  category: "Bebidas",
  description: null,
  basePriceCents: 5000,
  kind: "item" as const,
};

const assignment = (branchId: string, quantityOnHand: number | null) => ({
  branchId,
  trackStock: quantityOnHand !== null,
  quantityOnHand,
  visiblePublicly: true,
});

async function merchantWithBranch(
  tx: Parameters<Parameters<typeof withRollback>[1]>[0],
) {
  const merchant = await insertMerchant(tx);
  const userId = await insertAuthUser(tx);
  const [branch] = await tx
    .select()
    .from(branches)
    .where(eq(branches.merchantId, merchant.id));
  return { merchant, userId, branch };
}

describe("costo y margen", () => {
  it("guarda el costo, admite cero y lo deja null cuando no se captura", () =>
    withRollback(db, async (tx) => {
      const { merchant, userId, branch } = await merchantWithBranch(tx);
      const create = (name: string, costCents?: number | null) =>
        createProductWithBranches(
          tx as never,
          merchant.id,
          userId,
          randomUUID(),
          { ...input, name, costCents },
          [assignment(branch.id, null)],
        );

      const withCost = await create("Con costo", 3000);
      const zero = await create("Costo cero", 0);
      const without = await create("Sin costo");
      if (!withCost.ok || !zero.ok || !without.ok)
        throw new Error("alta falló");

      const detail = await getProduct(
        tx as never,
        merchant.id,
        withCost.productId,
      );
      expect(detail?.costCents).toBe(3000);
      // El costo es del producto: la oferta lo hereda para calcular margen.
      expect(detail?.offers[0].costCents).toBe(3000);
      expect(
        (await getProduct(tx as never, merchant.id, zero.productId))?.costCents,
      ).toBe(0);
      expect(
        (await getProduct(tx as never, merchant.id, without.productId))
          ?.costCents,
      ).toBeNull();
    }));

  it("rechaza costos negativos o fuera del techo sin escribir", () =>
    withRollback(db, async (tx) => {
      const { merchant, userId, branch } = await merchantWithBranch(tx);
      const create = (costCents: number) =>
        createProductWithBranches(
          tx as never,
          merchant.id,
          userId,
          randomUUID(),
          { ...input, name: `Costo ${costCents}`, costCents },
          [assignment(branch.id, null)],
        );
      for (const cost of [-1, 1.5, 100_000_000, NaN, Infinity])
        expect(await create(cost)).toMatchObject({ error: "invalid_cost" });
      expect(
        await tx
          .select()
          .from(products)
          .where(eq(products.merchantId, merchant.id)),
      ).toHaveLength(0);
    }));

  it("el margen cambia por sucursal con el mismo costo", () =>
    withRollback(db, async (tx) => {
      const { merchant, userId, branch } = await merchantWithBranch(tx);
      const [north] = await tx
        .insert(branches)
        .values({ merchantId: merchant.id, name: "Norte" })
        .returning();
      const created = await createProductWithBranches(
        tx as never,
        merchant.id,
        userId,
        randomUUID(),
        { ...input, costCents: 3000 },
        [
          assignment(branch.id, null),
          { ...assignment(north.id, null), priceCentsOverride: 6550 },
        ],
      );
      if (!created.ok) throw new Error(created.error);
      const detail = await getProduct(
        tx as never,
        merchant.id,
        created.productId,
      );
      const margins = new Map(
        detail!.offers.map((offer) => [
          offer.branchName,
          marginOf(offer.effectivePriceCents, offer.costCents),
        ]),
      );
      // Principal cobra el base 5000; Norte cobra 6550. Mismo costo, dos márgenes.
      expect(margins.get("Principal")).toEqual({
        marginCents: 2000,
        marginPercent: 40,
      });
      expect(margins.get("Norte")).toEqual({
        marginCents: 3550,
        marginPercent: 54,
      });
    }));

  it("actualizar el costo no toca el precio ni el de las sucursales", () =>
    withRollback(db, async (tx) => {
      const { merchant, userId, branch } = await merchantWithBranch(tx);
      const created = await createProductWithBranches(
        tx as never,
        merchant.id,
        userId,
        randomUUID(),
        { ...input, costCents: 3000 },
        [assignment(branch.id, 4)],
      );
      if (!created.ok) throw new Error(created.error);
      expect(
        await updateProduct(tx as never, merchant.id, created.productId, {
          ...input,
          costCents: 3500,
        }),
      ).toEqual({ ok: true });
      const detail = await getProduct(
        tx as never,
        merchant.id,
        created.productId,
      );
      expect(detail?.costCents).toBe(3500);
      expect(detail?.basePriceCents).toBe(5000);
      expect(detail?.offers[0].effectivePriceCents).toBe(5000);
      expect(detail?.offers[0].quantityOnHand).toBe(4);
    }));

  it("conserva el hash de las altas registradas antes del costo", () =>
    withRollback(db, async (tx) => {
      const { merchant, userId, branch } = await merchantWithBranch(tx);
      const key = randomUUID();
      const legacyHash = createHash("sha256")
        .update(
          JSON.stringify({
            product: {
              name: input.name,
              category: input.category,
              description: input.description,
              basePriceCents: input.basePriceCents,
              kind: input.kind,
            },
            assignments: [
              {
                branchId: branch.id,
                trackStock: false,
                quantityOnHand: null,
                visiblePublicly: true,
              },
            ],
          }),
        )
        .digest("hex");
      // Sin costo, el JSON normalizado sigue siendo el de antes.
      expect(
        creationRequestHash({ ...input, costCents: null }, [
          {
            branchId: branch.id,
            trackStock: false,
            quantityOnHand: null,
            visiblePublicly: true,
            priceCentsOverride: null,
          },
        ]),
      ).toBe(legacyHash);

      const created = await createProductWithBranches(
        tx as never,
        merchant.id,
        userId,
        key,
        input,
        [assignment(branch.id, null)],
      );
      if (!created.ok) throw new Error(created.error);
      await tx
        .update(productCreationRequests)
        .set({ payloadHash: legacyHash })
        .where(
          and(
            eq(productCreationRequests.merchantId, merchant.id),
            eq(productCreationRequests.idempotencyKey, key),
          ),
        );
      // El reintento de una solicitud previa devuelve el mismo producto.
      expect(
        await createProductWithBranches(
          tx as never,
          merchant.id,
          userId,
          key,
          input,
          [assignment(branch.id, null)],
        ),
      ).toEqual(created);
      // Un costo con la misma clave sí es un cambio de datos.
      expect(
        await createProductWithBranches(
          tx as never,
          merchant.id,
          userId,
          key,
          { ...input, costCents: 3000 },
          [assignment(branch.id, null)],
        ),
      ).toEqual({ ok: false, error: "idempotency_conflict" });
    }));

  it("el margen de una venta no cambia si el costo sube después", async () => {
    const merchant = await insertMerchant(db as never);
    const userId = await insertAuthUser(db as never);
    const [branch] = await db
      .select()
      .from(branches)
      .where(eq(branches.merchantId, merchant.id));
    try {
      const created = await createProductWithBranches(
        db,
        merchant.id,
        userId,
        randomUUID(),
        { ...input, costCents: 3000 },
        [assignment(branch.id, 10)],
      );
      if (!created.ok) throw new Error(created.error);

      const { saveBranchPublication } = await import("@/modules/menu/service");
      await saveBranchPublication(db, merchant.id, branch.id, {
        address: "Calle 1",
        whatsappPhone: "",
        published: true,
        ordersPaused: false,
        menuCashEnabled: true,
      });
      const { createManualMenuOrder } =
        await import("@/modules/menu/manual-checkout");
      const order = await createManualMenuOrder(db, {
        merchantId: merchant.id,
        branchId: branch.id,
        idempotencyKey: randomUUID(),
        whatsapp: "5512345678",
        customerName: "Ana",
        lines: [
          { productId: created.productId, quantity: 2, unitPriceCents: 5000 },
        ],
        paymentMethod: "cash",
        deliveryMethod: "pickup",
        deliveryAddress: null,
      });
      if (!order.ok) throw new Error(order.error);

      const [line] = await db
        .select()
        .from(saleLines)
        .where(eq(saleLines.productId, created.productId));
      expect(line.unitCostCents).toBe(3000);
      expect(marginOf(line.unitPriceCents, line.unitCostCents)).toEqual({
        marginCents: 2000,
        marginPercent: 40,
      });

      // El proveedor sube el costo: la venta anterior conserva su margen.
      await updateProduct(db, merchant.id, created.productId, {
        ...input,
        costCents: 4000,
      });
      const [after] = await db
        .select()
        .from(saleLines)
        .where(eq(saleLines.productId, created.productId));
      expect(after.unitCostCents).toBe(3000);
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

  it("una venta sin costo capturado queda sin margen, no en cero", async () => {
    const merchant = await insertMerchant(db as never);
    const userId = await insertAuthUser(db as never);
    const [branch] = await db
      .select()
      .from(branches)
      .where(eq(branches.merchantId, merchant.id));
    try {
      const created = await createProductWithBranches(
        db,
        merchant.id,
        userId,
        randomUUID(),
        input,
        [assignment(branch.id, 5)],
      );
      if (!created.ok) throw new Error(created.error);
      const { saveBranchPublication } = await import("@/modules/menu/service");
      await saveBranchPublication(db, merchant.id, branch.id, {
        address: "Calle 1",
        whatsappPhone: "",
        published: true,
        ordersPaused: false,
        menuCashEnabled: true,
      });
      const { createManualMenuOrder } =
        await import("@/modules/menu/manual-checkout");
      const order = await createManualMenuOrder(db, {
        merchantId: merchant.id,
        branchId: branch.id,
        idempotencyKey: randomUUID(),
        whatsapp: "5512345678",
        customerName: "Ana",
        lines: [
          { productId: created.productId, quantity: 1, unitPriceCents: 5000 },
        ],
        paymentMethod: "cash",
        deliveryMethod: "pickup",
        deliveryAddress: null,
      });
      if (!order.ok) throw new Error(order.error);
      const [line] = await db
        .select()
        .from(saleLines)
        .where(eq(saleLines.productId, created.productId));
      expect(line.unitCostCents).toBeNull();
      expect(marginOf(line.unitPriceCents, line.unitCostCents)).toBeNull();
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
});
