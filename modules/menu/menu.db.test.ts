import { afterAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { branches, merchants } from "@/adapters/db/schema";
import {
  createTestDb,
  insertAuthUser,
  insertMerchant,
  withRollback,
} from "@/adapters/db/testing";
import { insertAdditionalBranch } from "@/modules/branches/service";
import {
  assignProductToBranch,
  createProduct,
  updateBranchOffer,
} from "@/modules/catalog/service";
import { getPublicMenu, saveBranchPublication } from "./service";

const { db, close } = createTestDb();
afterAll(close);

describe("menú público por sucursal", () => {
  it("abre directo con una sucursal, pide elegir con dos y oculta lo no publicado", () =>
    withRollback(db, async (tx) => {
      const merchant = await insertMerchant(tx);
      const userId = await insertAuthUser(tx);
      const extra = await insertAdditionalBranch(tx as never, {
        userId,
        merchantId: merchant.id,
        name: "Plaza",
      });
      if (!extra.ok) throw new Error("sucursal");

      const created = await createProduct(tx as never, merchant.id, {
        name: "Taco de pastor",
        category: "Tacos",
        description: null,
        basePriceCents: 2000,
        kind: "item",
      });
      if (!created.ok) throw new Error(created.error);
      const hidden = await createProduct(tx as never, merchant.id, {
        name: "Agua del día",
        category: "Bebidas",
        description: null,
        basePriceCents: 1500,
        kind: "item",
      });
      if (!hidden.ok) throw new Error(hidden.error);

      const rows = await tx
        .select()
        .from(branches)
        .where(eq(branches.merchantId, merchant.id));
      const centro = rows.find((branch) => branch.name === "Principal");
      const plaza = rows.find((branch) => branch.name === "Plaza");
      if (!centro || !plaza) throw new Error("faltan sucursales");

      for (const branchId of [centro.id, plaza.id]) {
        expect(
          (
            await assignProductToBranch(
              tx as never,
              merchant.id,
              created.productId,
              branchId,
            )
          ).ok,
        ).toBe(true);
        expect(
          (
            await assignProductToBranch(
              tx as never,
              merchant.id,
              hidden.productId,
              branchId,
            )
          ).ok,
        ).toBe(true);
      }

      expect(
        (
          await updateBranchOffer(
            tx as never,
            merchant.id,
            created.productId,
            centro.id,
            {
              availability: "available",
              priceCentsOverride: 2500,
              trackStock: true,
              visiblePublicly: true,
            },
          )
        ).ok,
      ).toBe(true);
      expect(
        (
          await updateBranchOffer(
            tx as never,
            merchant.id,
            created.productId,
            plaza.id,
            {
              availability: "sold_out",
              priceCentsOverride: 3000,
              trackStock: false,
              visiblePublicly: true,
            },
          )
        ).ok,
      ).toBe(true);

      const [codeRow] = await tx
        .select({ publicCode: merchants.publicCode })
        .from(merchants)
        .where(eq(merchants.id, merchant.id));
      const code = codeRow?.publicCode ?? "";

      expect((await getPublicMenu(tx as never, code)).kind).toBe("unavailable");

      expect(
        (
          await saveBranchPublication(tx as never, merchant.id, centro.id, {
            address: "Calle Centro 1",
            whatsappPhone: "",
            published: true,
            ordersPaused: false,
          })
        ).ok,
      ).toBe(true);

      const one = await getPublicMenu(tx as never, code);
      expect(one.kind).toBe("open");
      if (one.kind !== "open") return;
      expect(one.festiveEnabled).toBe(false);
      await tx
        .update(merchants)
        .set({ menuFestiveEnabled: true })
        .where(eq(merchants.id, merchant.id));
      expect(await getPublicMenu(tx as never, code)).toMatchObject({
        kind: "open",
        festiveEnabled: true,
      });
      await tx
        .update(merchants)
        .set({ menuFestiveEnabled: false })
        .where(eq(merchants.id, merchant.id));
      expect(await getPublicMenu(tx as never, code)).toMatchObject({
        kind: "open",
        festiveEnabled: false,
      });
      expect(one.branch.name).toBe("Principal");
      expect(one.branch.address).toBe("Calle Centro 1");
      expect(one.offers.map((offer) => offer.name)).toEqual(["Taco de pastor"]);
      expect(one.offers[0]).toMatchObject({
        priceCents: 2500,
        availableUnits: 0,
        soldOut: true,
      });

      expect(
        (
          await saveBranchPublication(tx as never, merchant.id, plaza.id, {
            address: "Calle Plaza 2",
            whatsappPhone: "5512345678",
            published: true,
            ordersPaused: true,
          })
        ).ok,
      ).toBe(true);

      const many = await getPublicMenu(tx as never, code);
      expect(many.kind).toBe("choose");
      if (many.kind !== "choose") return;
      expect(many.branches.map((branch) => branch.name).sort()).toEqual([
        "Plaza",
        "Principal",
      ]);

      const atPlaza = await getPublicMenu(tx as never, code, plaza.id);
      expect(atPlaza.kind).toBe("open");
      if (atPlaza.kind !== "open") return;
      expect(atPlaza.branch.ordersPaused).toBe(true);
      expect(atPlaza.offers[0]).toMatchObject({
        priceCents: 3000,
        soldOut: true,
        availableUnits: null,
      });
      expect(
        atPlaza.offers.some((offer) => offer.name === "Agua del día"),
      ).toBe(false);
    }));
});
