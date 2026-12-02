import { afterAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { merchantUsers } from "@/adapters/db/schema";
import {
  createTestDb,
  insertAuthUser,
  insertMerchant,
  withRollback,
} from "@/adapters/db/testing";
import {
  activateMerchantForUser,
  findMerchantIdForUser,
} from "./merchant-access";

const { db, close } = createTestDb();
afterAll(close);

describe("findMerchantIdForUser", () => {
  it("devuelve el comercio vinculado al usuario", () =>
    withRollback(db, async (tx) => {
      const merchant = await insertMerchant(tx);
      const userId = await insertAuthUser(tx);
      await tx.insert(merchantUsers).values({
        userId,
        merchantId: merchant.id,
        isActive: true,
      });

      expect(await findMerchantIdForUser(tx as never, userId)).toBe(
        merchant.id,
      );
    }));

  it("devuelve null para un usuario sin comercio", () =>
    withRollback(db, async (tx) => {
      const userId = await insertAuthUser(tx);

      expect(await findMerchantIdForUser(tx as never, userId)).toBeNull();
    }));

  it("devuelve null para un usuario desconocido", () =>
    withRollback(db, async (tx) => {
      const unknown = "00000000-0000-4000-8000-0000000000ff";

      expect(await findMerchantIdForUser(tx as never, unknown)).toBeNull();
    }));

  it("cada usuario resuelve solo SU comercio, nunca el de otro", () =>
    withRollback(db, async (tx) => {
      const merchantA = await insertMerchant(tx);
      const merchantB = await insertMerchant(tx);
      const userA = await insertAuthUser(tx);
      const userB = await insertAuthUser(tx);
      await tx.insert(merchantUsers).values([
        { userId: userA, merchantId: merchantA.id, isActive: true },
        { userId: userB, merchantId: merchantB.id, isActive: true },
      ]);

      expect(await findMerchantIdForUser(tx as never, userA)).toBe(
        merchantA.id,
      );
      expect(await findMerchantIdForUser(tx as never, userB)).toBe(
        merchantB.id,
      );
    }));

  it("con varios comercios devuelve el activo", () =>
    withRollback(db, async (tx) => {
      const userId = await insertAuthUser(tx);
      const older = await insertMerchant(tx);
      const current = await insertMerchant(tx);
      await tx.insert(merchantUsers).values([
        {
          userId,
          merchantId: older.id,
          isActive: false,
          createdAt: new Date("2020-01-01T00:00:00.000Z"),
        },
        {
          userId,
          merchantId: current.id,
          isActive: true,
          createdAt: new Date("2024-01-01T00:00:00.000Z"),
        },
      ]);

      expect(await findMerchantIdForUser(tx as never, userId)).toBe(current.id);
    }));

  it("sin activo usa el comercio más antiguo y lo marca", () =>
    withRollback(db, async (tx) => {
      const userId = await insertAuthUser(tx);
      const older = await insertMerchant(tx);
      const newer = await insertMerchant(tx);
      await tx.insert(merchantUsers).values([
        {
          userId,
          merchantId: newer.id,
          isActive: false,
          createdAt: new Date("2024-06-01T00:00:00.000Z"),
        },
        {
          userId,
          merchantId: older.id,
          isActive: false,
          createdAt: new Date("2020-01-01T00:00:00.000Z"),
        },
      ]);

      expect(await findMerchantIdForUser(tx as never, userId)).toBe(older.id);

      const [marked] = await tx
        .select({ isActive: merchantUsers.isActive })
        .from(merchantUsers)
        .where(eq(merchantUsers.merchantId, older.id));
      expect(marked?.isActive).toBe(true);
    }));

  it("activar un comercio ajeno no cambia el activo", () =>
    withRollback(db, async (tx) => {
      const owner = await insertAuthUser(tx);
      const stranger = await insertAuthUser(tx);
      const own = await insertMerchant(tx);
      const other = await insertMerchant(tx);
      await tx.insert(merchantUsers).values([
        { userId: owner, merchantId: own.id, isActive: true },
        { userId: stranger, merchantId: other.id, isActive: true },
      ]);

      expect(await activateMerchantForUser(tx as never, owner, other.id)).toBe(
        false,
      );
      expect(await findMerchantIdForUser(tx as never, owner)).toBe(own.id);
    }));
});
