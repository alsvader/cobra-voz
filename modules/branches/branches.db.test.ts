import { afterAll, describe, expect, it } from "vitest";
import { and, eq } from "drizzle-orm";
import {
  branches,
  charges,
  merchants,
  merchantUsers,
} from "@/adapters/db/schema";
import {
  createTestDb,
  insertAuthUser,
  insertCharge,
  insertMerchant,
  withRollback,
} from "@/adapters/db/testing";
import {
  activateBranchForUser,
  ensurePrincipalBranch,
  findActiveBranchForUser,
  insertAdditionalBranch,
  PRINCIPAL_BRANCH_NAME,
  renameBranch,
  setBranchEnabled,
} from "./service";

const { db, close } = createTestDb();
afterAll(close);

describe("findActiveBranchForUser", () => {
  it("devuelve la sucursal guardada en el vínculo", () =>
    withRollback(db, async (tx) => {
      const merchant = await insertMerchant(tx);
      const userId = await insertAuthUser(tx);
      const [principal] = await tx
        .select()
        .from(branches)
        .where(eq(branches.merchantId, merchant.id));
      const created = await insertAdditionalBranch(tx as never, {
        userId,
        merchantId: merchant.id,
        name: "Norte",
      });
      if (!created.ok) throw new Error("alta");
      await tx
        .insert(merchantUsers)
        .values({
          userId,
          merchantId: merchant.id,
          isActive: true,
          branchId: principal.id,
        })
        .onConflictDoNothing();
      await tx
        .update(merchantUsers)
        .set({ branchId: principal.id })
        .where(eq(merchantUsers.userId, userId));

      const active = await findActiveBranchForUser(
        tx as never,
        userId,
        merchant.id,
      );
      expect(active).toEqual({
        id: principal.id,
        name: PRINCIPAL_BRANCH_NAME,
      });
    }));

  it("no activa una sucursal de otro comercio", () =>
    withRollback(db, async (tx) => {
      const merchant = await insertMerchant(tx);
      const other = await insertMerchant(tx);
      const userId = await insertAuthUser(tx);
      const [own] = await tx
        .select()
        .from(branches)
        .where(eq(branches.merchantId, merchant.id));
      const [foreign] = await tx
        .select()
        .from(branches)
        .where(eq(branches.merchantId, other.id));
      await tx.insert(merchantUsers).values({
        userId,
        merchantId: merchant.id,
        isActive: true,
        branchId: own.id,
      });

      expect(
        await activateBranchForUser(
          tx as never,
          userId,
          merchant.id,
          foreign.id,
        ),
      ).toBe(false);
      const active = await findActiveBranchForUser(
        tx as never,
        userId,
        merchant.id,
      );
      expect(active.id).toBe(own.id);
    }));
});

describe("insertAdditionalBranch", () => {
  it("crea la sucursal en el comercio, la deja activa y conserva los cobros de Principal", () =>
    withRollback(db, async (tx) => {
      const merchant = await insertMerchant(tx);
      const userId = await insertAuthUser(tx);
      const [principal] = await tx
        .select()
        .from(branches)
        .where(eq(branches.merchantId, merchant.id));
      await tx.insert(merchantUsers).values({
        userId,
        merchantId: merchant.id,
        isActive: true,
        branchId: principal.id,
      });
      const charge = await insertCharge(tx, merchant.id);
      const before = await tx.select({ id: merchants.id }).from(merchants);

      const created = await insertAdditionalBranch(tx as never, {
        userId,
        merchantId: merchant.id,
        name: "Sur",
      });

      expect(created).toMatchObject({ ok: true });
      const after = await tx.select({ id: merchants.id }).from(merchants);
      expect(after).toHaveLength(before.length);
      const [link] = await tx
        .select({ branchId: merchantUsers.branchId })
        .from(merchantUsers)
        .where(eq(merchantUsers.userId, userId));
      expect(link?.branchId).not.toBe(principal.id);
      const [kept] = await tx
        .select({ branchId: charges.branchId })
        .from(charges)
        .where(eq(charges.id, charge.id));
      expect(kept?.branchId).toBe(principal.id);
    }));

  it("no inserta un nombre repetido", () =>
    withRollback(db, async (tx) => {
      const merchant = await insertMerchant(tx);
      const userId = await insertAuthUser(tx);
      const [principal] = await tx
        .select()
        .from(branches)
        .where(eq(branches.merchantId, merchant.id));
      await tx.insert(merchantUsers).values({
        userId,
        merchantId: merchant.id,
        isActive: true,
        branchId: principal.id,
      });

      expect(
        await insertAdditionalBranch(tx as never, {
          userId,
          merchantId: merchant.id,
          name: " principal ",
        }),
      ).toEqual({ ok: false, error: "name_taken" });
    }));
});

describe("renameBranch", () => {
  it("renombra la inicial sin crear otra Principal", () =>
    withRollback(db, async (tx) => {
      const merchant = await insertMerchant(tx);
      const [principal] = await tx
        .select()
        .from(branches)
        .where(eq(branches.merchantId, merchant.id));

      expect(
        await renameBranch(tx as never, merchant.id, principal.id, " Centro "),
      ).toEqual({ ok: true, name: "Centro" });
      expect(await ensurePrincipalBranch(tx as never, merchant.id)).toBe(
        principal.id,
      );

      const rows = await tx
        .select()
        .from(branches)
        .where(eq(branches.merchantId, merchant.id));
      expect(rows).toHaveLength(1);
      expect(rows[0]?.name).toBe("Centro");
      expect(rows[0]?.isInitial).toBe(true);
    }));

  it("rechaza un nombre repetido en el mismo comercio", () =>
    withRollback(db, async (tx) => {
      const merchant = await insertMerchant(tx);
      const userId = await insertAuthUser(tx);
      const created = await insertAdditionalBranch(tx as never, {
        userId,
        merchantId: merchant.id,
        name: "Norte",
      });
      if (!created.ok) throw new Error("alta");
      const [principal] = await tx
        .select()
        .from(branches)
        .where(
          and(
            eq(branches.merchantId, merchant.id),
            eq(branches.isInitial, true),
          ),
        );

      expect(
        await renameBranch(tx as never, merchant.id, principal.id, " norte "),
      ).toEqual({ ok: false, error: "name_taken" });
    }));
});

describe("setBranchEnabled", () => {
  it("no deshabilita la única sucursal y conserva el cobro", () =>
    withRollback(db, async (tx) => {
      const merchant = await insertMerchant(tx);
      const userId = await insertAuthUser(tx);
      const [principal] = await tx
        .select()
        .from(branches)
        .where(eq(branches.merchantId, merchant.id));
      await tx.insert(merchantUsers).values({
        userId,
        merchantId: merchant.id,
        isActive: true,
        branchId: principal.id,
      });
      const charge = await insertCharge(tx, merchant.id);

      expect(
        await setBranchEnabled(tx as never, {
          userId,
          merchantId: merchant.id,
          branchId: principal.id,
          enabled: false,
        }),
      ).toEqual({ ok: false, error: "last_enabled" });

      const [stored] = await tx
        .select({ disabledAt: branches.disabledAt })
        .from(branches)
        .where(eq(branches.id, principal.id));
      expect(stored?.disabledAt).toBeNull();
      const [still] = await tx
        .select({ id: charges.id })
        .from(charges)
        .where(eq(charges.id, charge.id));
      expect(still?.id).toBe(charge.id);
    }));

  it("al deshabilitar la activa pasa a la más antigua que queda, y habilitar no la vuelve a elegir", () =>
    withRollback(db, async (tx) => {
      const merchant = await insertMerchant(tx);
      const userId = await insertAuthUser(tx);
      const [principal] = await tx
        .select()
        .from(branches)
        .where(eq(branches.merchantId, merchant.id));
      await tx.insert(merchantUsers).values({
        userId,
        merchantId: merchant.id,
        isActive: true,
        branchId: principal.id,
      });
      const created = await insertAdditionalBranch(tx as never, {
        userId,
        merchantId: merchant.id,
        name: "Norte",
      });
      if (!created.ok) throw new Error("alta");
      await tx
        .update(merchantUsers)
        .set({ branchId: created.branchId })
        .where(eq(merchantUsers.userId, userId));

      expect(
        await setBranchEnabled(tx as never, {
          userId,
          merchantId: merchant.id,
          branchId: created.branchId,
          enabled: false,
        }),
      ).toEqual({ ok: true, switched: true });
      expect(
        await findActiveBranchForUser(tx as never, userId, merchant.id),
      ).toEqual({ id: principal.id, name: PRINCIPAL_BRANCH_NAME });

      expect(
        await setBranchEnabled(tx as never, {
          userId,
          merchantId: merchant.id,
          branchId: created.branchId,
          enabled: true,
        }),
      ).toEqual({ ok: true, switched: false });
      expect(
        (await findActiveBranchForUser(tx as never, userId, merchant.id)).id,
      ).toBe(principal.id);
    }));
});
