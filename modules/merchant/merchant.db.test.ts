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
import {
  getMerchantProfile,
  renameMerchantForMember,
  updateMerchantName,
} from "./service";
import {
  findMerchantIdForUser,
  listMerchantsForUser,
  setMerchantEnabledForUser,
} from "@/modules/identity/merchant-access";

const { db, close } = createTestDb();
afterAll(close);

describe("getMerchantProfile", () => {
  it("expone solo nombre, etiqueta de cuenta y zona horaria", () =>
    withRollback(db, async (tx) => {
      const merchant = await insertMerchant(tx);

      const profile = await getMerchantProfile(tx as never, merchant.id);

      expect(Object.keys(profile ?? {}).sort()).toEqual([
        "menuBannerKey",
        "menuLogoKey",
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

describe("renameMerchantForMember", () => {
  it("cambia un negocio que no está activo y deja el activo como estaba", () =>
    withRollback(db, async (tx) => {
      const userId = await insertAuthUser(tx);
      const active = await insertMerchant(tx, "Activo");
      const other = await insertMerchant(tx, "Otro");
      await tx.insert(merchantUsers).values([
        {
          userId,
          merchantId: active.id,
          isActive: true,
          branchId: await ensurePrincipalBranch(tx as never, active.id),
        },
        {
          userId,
          merchantId: other.id,
          isActive: false,
          branchId: await ensurePrincipalBranch(tx as never, other.id),
        },
      ]);

      expect(
        await renameMerchantForMember(tx as never, userId, other.id, " Local "),
      ).toEqual({ ok: true, name: "Local" });
      expect((await getMerchantProfile(tx as never, active.id))?.name).toBe(
        "Activo",
      );
    }));

  it("no renombra un comercio de otra cuenta", () =>
    withRollback(db, async (tx) => {
      const userId = await insertAuthUser(tx);
      const foreign = await insertMerchant(tx, "Ajeno");

      expect(
        await renameMerchantForMember(tx as never, userId, foreign.id, "Nuevo"),
      ).toEqual({ ok: false, error: "not_found" });
      expect((await getMerchantProfile(tx as never, foreign.id))?.name).toBe(
        "Ajeno",
      );
    }));
});

describe("setMerchantEnabledForUser", () => {
  it("no deshabilita el único negocio", () =>
    withRollback(db, async (tx) => {
      const userId = await insertAuthUser(tx);
      const merchant = await insertMerchant(tx, "Único");
      await tx.insert(merchantUsers).values({
        userId,
        merchantId: merchant.id,
        isActive: true,
        branchId: await ensurePrincipalBranch(tx as never, merchant.id),
      });

      expect(
        await setMerchantEnabledForUser(tx as never, {
          userId,
          merchantId: merchant.id,
          enabled: false,
        }),
      ).toEqual({ ok: false, error: "last_enabled" });
      const [stored] = await tx
        .select({ disabledAt: merchants.disabledAt })
        .from(merchants)
        .where(eq(merchants.id, merchant.id));
      expect(stored?.disabledAt).toBeNull();
    }));

  it("al deshabilitar el activo pasa al más antiguo que queda, y habilitar no lo vuelve a elegir", () =>
    withRollback(db, async (tx) => {
      const userId = await insertAuthUser(tx);
      const older = await insertMerchant(tx, "Viejo");
      const newer = await insertMerchant(tx, "Nuevo");
      await tx.insert(merchantUsers).values([
        {
          userId,
          merchantId: older.id,
          isActive: false,
          branchId: await ensurePrincipalBranch(tx as never, older.id),
          createdAt: new Date("2020-01-01T00:00:00.000Z"),
          updatedAt: new Date("2020-01-01T00:00:00.000Z"),
        },
        {
          userId,
          merchantId: newer.id,
          isActive: true,
          branchId: await ensurePrincipalBranch(tx as never, newer.id),
          createdAt: new Date("2020-01-02T00:00:00.000Z"),
          updatedAt: new Date("2020-01-02T00:00:00.000Z"),
        },
      ]);

      expect(
        await setMerchantEnabledForUser(tx as never, {
          userId,
          merchantId: newer.id,
          enabled: false,
        }),
      ).toEqual({ ok: true, switched: true });
      expect(await findMerchantIdForUser(tx as never, userId)).toBe(older.id);
      expect(await listMerchantsForUser(tx as never, userId)).toEqual([
        expect.objectContaining({ id: older.id, name: "Viejo" }),
      ]);

      expect(
        await setMerchantEnabledForUser(tx as never, {
          userId,
          merchantId: newer.id,
          enabled: true,
        }),
      ).toEqual({ ok: true, switched: false });
      expect(await findMerchantIdForUser(tx as never, userId)).toBe(older.id);
      const visible = await listMerchantsForUser(tx as never, userId, {
        includeDisabled: true,
      });
      expect(visible.map((row) => row.id)).toEqual([older.id, newer.id]);
    }));
});
