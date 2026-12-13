import { afterAll, describe, expect, it } from "vitest";
import { eq, sql } from "drizzle-orm";
import { branches, productCategories, products } from "@/adapters/db/schema";
import {
  createTestDb,
  insertAuthUser,
  insertMerchant,
  pgErrorFrom,
  withRollback,
} from "@/adapters/db/testing";
import { insertAdditionalBranch } from "@/modules/branches/service";
import {
  adjustOfferStock,
  assignProductToBranch,
  createCategory,
  createProduct,
  getProduct,
  listCategories,
  renameCategory,
  productPhotoKey,
  setProductPhoto,
  updateBranchOffer,
  updateProduct,
} from "./service";

const { db, close } = createTestDb();
afterAll(close);

describe("catálogo por sucursal", () => {
  it("un producto asignado a dos sucursales se agota en una sin afectar a la otra", () =>
    withRollback(db, async (tx) => {
      const merchant = await insertMerchant(tx);
      const userId = await insertAuthUser(tx);
      const createdBranch = await insertAdditionalBranch(tx as never, {
        userId,
        merchantId: merchant.id,
        name: "Plaza",
      });
      if (!createdBranch.ok) throw new Error("sucursal");
      const detailBefore = await createProduct(tx as never, merchant.id, {
        name: "Combo pastor",
        category: "Combos",
        description: null,
        basePriceCents: 9500,
        kind: "bundle",
      });
      if (!detailBefore.ok) throw new Error(detailBefore.error);

      const [principal] = await tx
        .select({ id: products.id })
        .from(products)
        .where(eq(products.id, detailBefore.productId));
      expect(principal?.id).toBe(detailBefore.productId);

      const branchRows = await tx
        .select()
        .from(branches)
        .where(eq(branches.merchantId, merchant.id));
      const centro = branchRows.find((branch) => branch.name === "Principal");
      const plaza = branchRows.find((branch) => branch.name === "Plaza");
      if (!centro || !plaza) throw new Error("faltan sucursales");

      const assignedCentro = await assignProductToBranch(
        tx as never,
        merchant.id,
        detailBefore.productId,
        centro.id,
      );
      const assignedPlaza = await assignProductToBranch(
        tx as never,
        merchant.id,
        detailBefore.productId,
        plaza.id,
      );
      expect(assignedCentro.ok).toBe(true);
      expect(assignedPlaza.ok).toBe(true);

      const photo = await setProductPhoto(
        tx as never,
        merchant.id,
        detailBefore.productId,
        productPhotoKey(merchant.id, detailBefore.productId),
      );
      expect(photo.ok).toBe(true);

      const priced = await updateBranchOffer(
        tx as never,
        merchant.id,
        detailBefore.productId,
        plaza.id,
        {
          availability: "available",
          priceCentsOverride: 9900,
          trackStock: false,
          visiblePublicly: false,
        },
      );
      expect(priced.ok).toBe(true);

      const soldOut = await updateBranchOffer(
        tx as never,
        merchant.id,
        detailBefore.productId,
        plaza.id,
        {
          availability: "sold_out",
          priceCentsOverride: 9900,
          trackStock: false,
          visiblePublicly: false,
        },
      );
      expect(soldOut.ok).toBe(true);

      const detail = await getProduct(
        tx as never,
        merchant.id,
        detailBefore.productId,
      );
      expect(detail).not.toBeNull();
      const offerCentro = detail?.offers.find(
        (offer) => offer.branchId === centro.id,
      );
      const offerPlaza = detail?.offers.find(
        (offer) => offer.branchId === plaza.id,
      );
      const sharedPhoto = productPhotoKey(merchant.id, detailBefore.productId);
      expect(offerCentro).toMatchObject({
        availability: "available",
        effectivePriceCents: 9500,
        photoObjectKey: sharedPhoto,
      });
      expect(offerPlaza).toMatchObject({
        availability: "sold_out",
        effectivePriceCents: 9900,
        photoObjectKey: sharedPhoto,
      });
      expect(offerCentro?.photoObjectKey).toBe(offerPlaza?.photoObjectKey);
    }));

  it("un ajuste de conteo en una sucursal no cambia la cantidad de la otra", () =>
    withRollback(db, async (tx) => {
      const merchant = await insertMerchant(tx);
      const userId = await insertAuthUser(tx);
      const extra = await insertAdditionalBranch(tx as never, {
        userId,
        merchantId: merchant.id,
        name: "Norte",
      });
      if (!extra.ok) throw new Error("sucursal");
      const created = await createProduct(tx as never, merchant.id, {
        name: "Refresco",
        category: "Bebidas",
        description: null,
        basePriceCents: 2000,
        kind: "item",
      });
      if (!created.ok) throw new Error(created.error);
      const branchRows = await tx
        .select()
        .from(branches)
        .where(eq(branches.merchantId, merchant.id));
      const principal = branchRows.find((branch) => branch.isInitial);
      const norte = branchRows.find((branch) => branch.name === "Norte");
      if (!principal || !norte) throw new Error("faltan sucursales");

      await assignProductToBranch(
        tx as never,
        merchant.id,
        created.productId,
        principal.id,
      );
      await assignProductToBranch(
        tx as never,
        merchant.id,
        created.productId,
        norte.id,
      );
      for (const branchId of [principal.id, norte.id]) {
        const tracked = await updateBranchOffer(
          tx as never,
          merchant.id,
          created.productId,
          branchId,
          {
            availability: "available",
            priceCentsOverride: null,
            trackStock: true,
            visiblePublicly: true,
          },
        );
        expect(tracked.ok).toBe(true);
      }

      const adjusted = await adjustOfferStock(tx as never, {
        merchantId: merchant.id,
        productId: created.productId,
        branchId: principal.id,
        delta: 5,
        reason: "Llegó el pedido",
        userId,
      });
      expect(adjusted).toEqual({ ok: true, quantityAfter: 5 });

      const detail = await getProduct(
        tx as never,
        merchant.id,
        created.productId,
      );
      const home = detail?.offers.find(
        (offer) => offer.branchId === principal.id,
      );
      const other = detail?.offers.find((offer) => offer.branchId === norte.id);
      expect(home?.quantityOnHand).toBe(5);
      expect(other?.quantityOnHand).toBe(0);
      expect(other?.visiblePublicly).toBe(true);
    }));

  it("otro negocio no modifica el producto ni su oferta", () =>
    withRollback(db, async (tx) => {
      const owner = await insertMerchant(tx, "Taquería");
      const intruder = await insertMerchant(tx, "Ferretería");
      const created = await createProduct(tx as never, owner.id, {
        name: "Taco de pastor",
        category: "Tacos",
        description: null,
        basePriceCents: 2500,
        kind: "item",
      });
      if (!created.ok) throw new Error(created.error);
      const [branch] = await tx
        .select()
        .from(branches)
        .where(eq(branches.merchantId, owner.id));
      await assignProductToBranch(
        tx as never,
        owner.id,
        created.productId,
        branch.id,
      );

      const renamed = await updateProduct(
        tx as never,
        intruder.id,
        created.productId,
        {
          name: "Ajeno",
          category: "Tacos",
          description: null,
          basePriceCents: 2500,
          kind: "item",
        },
      );
      expect(renamed).toEqual({ ok: false, error: "not_found" });

      const stolen = await updateBranchOffer(
        tx as never,
        intruder.id,
        created.productId,
        branch.id,
        {
          availability: "sold_out",
          priceCentsOverride: null,
          trackStock: false,
          visiblePublicly: true,
        },
      );
      expect(stolen).toEqual({ ok: false, error: "offer_missing" });

      const detail = await getProduct(tx as never, owner.id, created.productId);
      expect(detail?.name).toBe("Taco de pastor");
      expect(detail?.offers[0]?.availability).toBe("available");
      expect(detail?.offers[0]?.visiblePublicly).toBe(false);
    }));

  it("guarda la categoría del negocio y no la de otro", () =>
    withRollback(db, async (tx) => {
      const owner = await insertMerchant(tx, "Taquería");
      const other = await insertMerchant(tx, "Ferretería");
      const created = await createProduct(tx as never, owner.id, {
        name: "Taco de pastor",
        category: "Tacos",
        description: null,
        basePriceCents: 2500,
        kind: "item",
      });
      const folded = await createProduct(tx as never, owner.id, {
        name: "Taco de suadero",
        category: "tacos",
        description: null,
        basePriceCents: 2800,
        kind: "item",
      });
      if (!created.ok || !folded.ok) throw new Error("producto");

      const categories = await tx
        .select()
        .from(productCategories)
        .where(eq(productCategories.merchantId, owner.id));
      expect(categories).toHaveLength(1);
      expect(categories[0]?.name).toBe("Tacos");

      const rows = await tx
        .select({ categoryId: products.categoryId })
        .from(products)
        .where(eq(products.merchantId, owner.id));
      expect(rows.every((row) => row.categoryId === categories[0]?.id)).toBe(
        true,
      );

      const detail = await getProduct(tx as never, owner.id, folded.productId);
      expect(detail?.category).toBe("Tacos");

      const foreign = await createProduct(tx as never, other.id, {
        name: "Clavo",
        category: "Ferretería",
        description: null,
        basePriceCents: 100,
        kind: "item",
      });
      if (!foreign.ok) throw new Error(foreign.error);
      const [foreignCategory] = await tx
        .select({ id: productCategories.id })
        .from(productCategories)
        .where(eq(productCategories.merchantId, other.id));
      const error = await pgErrorFrom(tx, async (sp) => {
        await sp
          .update(products)
          .set({ categoryId: foreignCategory.id })
          .where(eq(products.id, created.productId));
      });
      expect(error.code).toBe("23503");
    }));

  it("la migración junta nombres que solo cambian en mayúsculas", () =>
    withRollback(db, async (tx) => {
      const merchant = await insertMerchant(tx);
      await tx.execute(sql`
        create temp table legacy_categories (
          merchant_id uuid not null,
          category text not null
        ) on commit drop
      `);
      await tx.execute(sql`
        insert into legacy_categories (merchant_id, category) values
          (${merchant.id}, 'Tacos'),
          (${merchant.id}, 'tacos'),
          (${merchant.id}, ' Bebidas ')
      `);
      const merged = await tx.execute<{ name: string }>(sql`
        select distinct on (merchant_id, lower(btrim(category)))
          btrim(category) as name
        from legacy_categories
        order by
          merchant_id,
          lower(btrim(category)),
          btrim(category) collate "C"
      `);
      expect(merged.map((row) => row.name).sort()).toEqual([
        "Bebidas",
        "Tacos",
      ]);
    }));

  it("renombrar la categoría cambia el nombre que ve el producto", () =>
    withRollback(db, async (tx) => {
      const merchant = await insertMerchant(tx, "Taquería");
      const created = await createProduct(tx as never, merchant.id, {
        name: "Taco de pastor",
        category: "Tacos",
        description: null,
        basePriceCents: 2500,
        kind: "item",
      });
      if (!created.ok) throw new Error(created.error);
      const listed = await listCategories(tx as never, merchant.id);
      expect(listed).toEqual([
        { id: listed[0]?.id, name: "Tacos", productCount: 1 },
      ]);
      const categoryId = listed[0]?.id;
      if (!categoryId) throw new Error("categoría");

      const intruder = await insertMerchant(tx, "Ferretería");
      const stolen = await renameCategory(
        tx as never,
        intruder.id,
        categoryId,
        "Ajeno",
      );
      expect(stolen).toEqual({ ok: false, error: "not_found" });

      const duplicate = await createCategory(tx as never, merchant.id, "tacos");
      expect(duplicate).toEqual({ ok: false, error: "category_taken" });

      const renamed = await renameCategory(
        tx as never,
        merchant.id,
        categoryId,
        "Antojitos",
      );
      expect(renamed).toEqual({ ok: true });
      const detail = await getProduct(
        tx as never,
        merchant.id,
        created.productId,
      );
      expect(detail?.category).toBe("Antojitos");
      const again = await listCategories(tx as never, merchant.id);
      expect(again.map((row) => row.name)).toEqual(["Antojitos"]);
    }));
});
