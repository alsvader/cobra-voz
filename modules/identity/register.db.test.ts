import { afterAll, describe, expect, it } from "vitest";
import { eq, sql } from "drizzle-orm";
import {
  charges,
  merchantPreferences,
  merchants,
  merchantUsers,
} from "@/adapters/db/schema";
import {
  createTestDb,
  insertAuthUser,
  insertCharge,
  withRollback,
} from "@/adapters/db/testing";
import { insertAdditionalMerchant, insertNewMerchant } from "./register";

const { db, close } = createTestDb();
afterAll(close);

describe("insertNewMerchant", () => {
  it("guarda el comercio, la preferencia y el vínculo con la cuenta compartida", () =>
    withRollback(db, async (tx) => {
      const userId = await insertAuthUser(tx);
      const { merchantId } = await insertNewMerchant(tx as never, {
        userId,
        name: "Empanadas del centro",
        bankAccountId: "acct-shared",
      });

      const [merchant] = await tx
        .select()
        .from(merchants)
        .where(eq(merchants.id, merchantId));
      const [link] = await tx
        .select()
        .from(merchantUsers)
        .where(eq(merchantUsers.userId, userId));
      const [preferences] = await tx
        .select()
        .from(merchantPreferences)
        .where(eq(merchantPreferences.merchantId, merchantId));

      expect(merchant?.name).toBe("Empanadas del centro");
      expect(merchant?.peyBankAccountId).toBe("acct-shared");
      expect(merchant?.timezone).toBe("America/Mexico_City");
      expect(merchant?.receivingAccountLabel).toBeNull();
      expect(link?.merchantId).toBe(merchantId);
      expect(link?.isActive).toBe(true);
      expect(preferences?.voiceAnnouncementsEnabled).toBe(true);
    }));
});

describe("insertAdditionalMerchant", () => {
  it("crea otro comercio de la misma cuenta, sin otro usuario, y lo deja activo", () =>
    withRollback(db, async (tx) => {
      const userId = await insertAuthUser(tx);
      const { merchantId: firstId } = await insertNewMerchant(tx as never, {
        userId,
        name: "Empanadas del centro",
        bankAccountId: "acct-shared",
      });
      const charge = await insertCharge(tx, firstId);
      const [usersBefore] = await tx.execute<{ n: number }>(
        sql`select count(*)::int as n from auth.users where id = ${userId}`,
      );

      const created = await insertAdditionalMerchant(tx as never, {
        userId,
        name: "Jugos del parque",
        bankAccountId: "acct-shared",
      });

      expect(created.ok).toBe(true);
      if (!created.ok) return;
      const [usersAfter] = await tx.execute<{ n: number }>(
        sql`select count(*)::int as n from auth.users where id = ${userId}`,
      );
      expect(usersAfter?.n).toBe(usersBefore?.n);

      const links = await tx
        .select()
        .from(merchantUsers)
        .where(eq(merchantUsers.userId, userId));
      expect(links).toHaveLength(2);
      expect(links.find((link) => link.merchantId === firstId)?.isActive).toBe(
        false,
      );
      expect(
        links.find((link) => link.merchantId === created.merchantId)?.isActive,
      ).toBe(true);

      const [second] = await tx
        .select({
          name: merchants.name,
          peyBankAccountId: merchants.peyBankAccountId,
          timezone: merchants.timezone,
        })
        .from(merchants)
        .where(eq(merchants.id, created.merchantId));
      expect(second).toEqual({
        name: "Jugos del parque",
        peyBankAccountId: "acct-shared",
        timezone: "America/Mexico_City",
      });

      const [kept] = await tx
        .select({ merchantId: charges.merchantId })
        .from(charges)
        .where(eq(charges.id, charge.id));
      expect(kept?.merchantId).toBe(firstId);
    }));

  it("no crea fila si el nombre se repite en la cuenta, es inválido o no hay cuenta Pey", () =>
    withRollback(db, async (tx) => {
      const userId = await insertAuthUser(tx);
      await insertNewMerchant(tx as never, {
        userId,
        name: "Empanadas del centro",
        bankAccountId: "acct-shared",
      });

      expect(
        await insertAdditionalMerchant(tx as never, {
          userId,
          name: "  empanadas DEL centro ",
          bankAccountId: "acct-shared",
        }),
      ).toEqual({ ok: false, error: "name_taken" });
      expect(
        await insertAdditionalMerchant(tx as never, {
          userId,
          name: " A ",
          bankAccountId: "acct-shared",
        }),
      ).toEqual({ ok: false, error: "invalid_name" });
      expect(
        await insertAdditionalMerchant(tx as never, {
          userId,
          name: "Jugos del parque",
          bankAccountId: null,
        }),
      ).toEqual({ ok: false, error: "account_not_configured" });

      const links = await tx
        .select()
        .from(merchantUsers)
        .where(eq(merchantUsers.userId, userId));
      expect(links).toHaveLength(1);
    }));
});
