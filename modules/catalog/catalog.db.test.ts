import { afterAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { branches, products } from "@/adapters/db/schema";
import {
  createTestDb,
  insertAuthUser,
  insertMerchant,
  withRollback,
} from "@/adapters/db/testing";
import { insertAdditionalBranch } from "@/modules/branches/service";
import {
  adjustOfferStock,
  assignProductToBranch,
  createProduct,
  getProduct,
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
});
