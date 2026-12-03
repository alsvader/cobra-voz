import { afterAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { merchantUsers } from "@/adapters/db/schema";
import {
  createTestDb,
  insertAuthUser,
  insertMerchant,
  withRollback,
  type Tx,
} from "@/adapters/db/testing";
import { ensurePrincipalBranch } from "@/modules/branches/service";
import {
  activateMerchantForUser,
  findMerchantIdForUser,
} from "./merchant-access";

async function member(
  tx: Tx,
  userId: string,
  merchantId: string,
  extra: Record<string, unknown> = {},
) {
  const branchId = await ensurePrincipalBranch(tx as never, merchantId);
  return { userId, merchantId, branchId, ...extra };
}

const { db, close } = createTestDb();
afterAll(close);

describe("findMerchantIdForUser", () => {
  it("devuelve el comercio vinculado al usuario", () =>
    withRollback(db, async (tx) => {
      const merchant = await insertMerchant(tx);
      const userId = await insertAuthUser(tx);
      await tx.insert(merchantUsers).values(
        await member(tx, userId, merchant.id, { isActive: true }),
      );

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
        await member(tx, userA, merchantA.id, { isActive: true }),
        await member(tx, userB, merchantB.id, { isActive: true }),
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
        await member(tx, userId, older.id, {
          isActive: false,
          createdAt: new Date("2020-01-01T00:00:00.000Z"),
        }),
        await member(tx, userId, current.id, {
          isActive: true,
          createdAt: new Date("2024-01-01T00:00:00.000Z"),
        }),
      ]);

      expect(await findMerchantIdForUser(tx as never, userId)).toBe(current.id);
    }));

  it("sin activo usa el comercio más antiguo y lo marca", () =>
    withRollback(db, async (tx) => {
      const userId = await insertAuthUser(tx);
      const older = await insertMerchant(tx);
      const newer = await insertMerchant(tx);
      await tx.insert(merchantUsers).values([
        await member(tx, userId, newer.id, {
          isActive: false,
          createdAt: new Date("2024-06-01T00:00:00.000Z"),
        }),
        await member(tx, userId, older.id, {
          isActive: false,
          createdAt: new Date("2020-01-01T00:00:00.000Z"),
        }),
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
        await member(tx, owner, own.id, { isActive: true }),
        await member(tx, stranger, other.id, { isActive: true }),
      ]);

      expect(await activateMerchantForUser(tx as never, owner, other.id)).toBe(
        false,
      );
      expect(await findMerchantIdForUser(tx as never, owner)).toBe(own.id);
    }));
});
