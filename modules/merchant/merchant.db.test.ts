import { eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import {
  createTestDb,
  insertAuthUser,
  insertMerchant,
  withRollback,
} from "@/adapters/db/testing";
import { merchants, merchantUsers } from "@/adapters/db/schema";
import { ensurePrincipalBranch } from "@/modules/branches/service";
import { getMerchantProfile, updateMerchantName } from "./service";

const { db, close } = createTestDb();
afterAll(close);

describe("getMerchantProfile", () => {
  it("expone solo nombre, etiqueta de cuenta y zona horaria", () =>
    withRollback(db, async (tx) => {
      const merchant = await insertMerchant(tx);

      const profile = await getMerchantProfile(tx as never, merchant.id);

      expect(Object.keys(profile ?? {}).sort()).toEqual([
        "name",
        "receivingAccountLabel",
        "timezone",
      ]);
      // Ningún dato bancario del proveedor llega al DTO.
      expect(JSON.stringify(profile)).not.toContain(merchant.peyBankAccountId);
    }));

  it("devuelve null si el comercio no existe", () =>
    withRollback(db, async (tx) => {
      const profile = await getMerchantProfile(
        tx as never,
        "00000000-0000-4000-8000-0000000000fe",
      );

      expect(profile).toBeNull();
    }));
});

describe("updateMerchantName", () => {
  it("guarda el nombre recortado sin tocar la cuenta ni otro comercio", () =>
    withRollback(db, async (tx) => {
      const merchant = await insertMerchant(tx);
      const other = await insertMerchant(tx);
      const userId = await insertAuthUser(tx);

      const result = await updateMerchantName(
        tx as never,
        merchant.id,
        "  Café del centro  ",
        userId,
      );

      expect(result).toEqual({
        ok: true,
        profile: {
          name: "Café del centro",
          receivingAccountLabel: null,
          timezone: "America/Mexico_City",
        },
      });
      expect(JSON.stringify(result)).not.toContain(merchant.peyBankAccountId);

      const [stored] = await tx
        .select({
          name: merchants.name,
          peyBankAccountId: merchants.peyBankAccountId,
        })
        .from(merchants)
        .where(eq(merchants.id, merchant.id));
      expect(stored).toEqual({
        name: "Café del centro",
        peyBankAccountId: merchant.peyBankAccountId,
      });

      const [untouched] = await tx
        .select({ name: merchants.name })
        .from(merchants)
        .where(eq(merchants.id, other.id));
      expect(untouched?.name).toBe(other.name);
    }));

  it("rechaza un nombre corto o largo y no lo guarda", () =>
    withRollback(db, async (tx) => {
      const merchant = await insertMerchant(tx);
      const userId = await insertAuthUser(tx);

      expect(
        await updateMerchantName(tx as never, merchant.id, " A ", userId),
      ).toEqual({ ok: false, error: "invalid_name" });
      expect(
        await updateMerchantName(
          tx as never,
          merchant.id,
          "a".repeat(81),
          userId,
        ),
      ).toEqual({ ok: false, error: "invalid_name" });

      const profile = await getMerchantProfile(tx as never, merchant.id);
      expect(profile?.name).toBe(merchant.name);
    }));

  it("rechaza el nombre de otro negocio de la misma cuenta", () =>
    withRollback(db, async (tx) => {
      const userId = await insertAuthUser(tx);
      const merchant = await insertMerchant(tx, "Kiosko norte");
      const sibling = await insertMerchant(tx, "Kiosko sur");
      await tx.insert(merchantUsers).values([
        {
          userId,
          merchantId: merchant.id,
          isActive: true,
          branchId: await ensurePrincipalBranch(tx as never, merchant.id),
        },
        {
          userId,
          merchantId: sibling.id,
          isActive: false,
          branchId: await ensurePrincipalBranch(tx as never, sibling.id),
        },
      ]);

      expect(
        await updateMerchantName(
          tx as never,
          merchant.id,
          " kiosko SUR ",
          userId,
        ),
      ).toEqual({ ok: false, error: "name_taken" });

      const profile = await getMerchantProfile(tx as never, merchant.id);
      expect(profile?.name).toBe("Kiosko norte");
    }));

  it("permite el mismo nombre en otra cuenta", () =>
    withRollback(db, async (tx) => {
      const userId = await insertAuthUser(tx);
      const otherUser = await insertAuthUser(tx);
      const merchant = await insertMerchant(tx, "La esquina");
      const foreign = await insertMerchant(tx, "La esquina");
      await tx.insert(merchantUsers).values([
        {
          userId,
          merchantId: merchant.id,
          isActive: true,
          branchId: await ensurePrincipalBranch(tx as never, merchant.id),
        },
        {
          userId: otherUser,
          merchantId: foreign.id,
          isActive: true,
          branchId: await ensurePrincipalBranch(tx as never, foreign.id),
        },
      ]);

      const result = await updateMerchantName(
        tx as never,
        merchant.id,
        "La esquina",
        userId,
      );
      expect(result.ok).toBe(true);
    }));
});
