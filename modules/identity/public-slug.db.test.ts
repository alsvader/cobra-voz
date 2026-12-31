import { afterAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { merchants } from "@/adapters/db/schema";
import {
  createTestDb,
  insertAuthUser,
  withRollback,
} from "@/adapters/db/testing";
import { insertAdditionalMerchant, insertNewMerchant } from "./register";

const { db, close } = createTestDb();
afterAll(close);

describe("slug público", () => {
  it("asigna slugs únicos entre cuentas y los mantiene al renombrar", () =>
    withRollback(db, async (tx) => {
      const firstUser = await insertAuthUser(tx);
      const secondUser = await insertAuthUser(tx);
      const name = `Café Único ${crypto.randomUUID()}`;
      const first = await insertNewMerchant(tx as never, {
        userId: firstUser,
        name,
        bankAccountId: "test",
      });
      const second = await insertNewMerchant(tx as never, {
        userId: secondUser,
        name,
        bankAccountId: "test",
      });
      const third = await insertAdditionalMerchant(tx as never, {
        userId: firstUser,
        name: name.replace("Café", "Cafe"),
        bankAccountId: "test",
      });
      expect(third.ok).toBe(true);
      if (!third.ok) return;
      const getSlug = async (id: string) =>
        (
          await tx
            .select({ slug: merchants.publicSlug })
            .from(merchants)
            .where(eq(merchants.id, id))
        )[0]!.slug;
      const base = await getSlug(first.merchantId);
      expect(base).toMatch(/^cafe-unico-/);
      expect(await getSlug(second.merchantId)).toBe(`${base}-2`);
      expect(await getSlug(third.merchantId)).toBe(`${base}-3`);
      await tx
        .update(merchants)
        .set({ name: "Nuevo nombre" })
        .where(eq(merchants.id, first.merchantId));
      expect(await getSlug(first.merchantId)).toBe(base);
    }));
  it("evita códigos antiguos, rutas reservadas y resultados vacíos", () =>
    withRollback(db, async (tx) => {
      const create = async (name: string) =>
        (
          await tx
            .insert(merchants)
            .values({ name, peyBankAccountId: "test" })
            .returning({ slug: merchants.publicSlug })
        )[0]!.slug;
      expect(await create("a".repeat(32))).toBe(`${"a".repeat(32)}-2`);
      expect(await create("og unavailable")).toBe("og-unavailable-2");
      expect(await create("☕☕")).toMatch(/^negocio(?:-\d+)?$/);
    }));
});
