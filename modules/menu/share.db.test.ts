import { afterAll, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { eq } from "drizzle-orm";
import { branches, merchants } from "@/adapters/db/schema";
import {
  createTestDb,
  insertMerchant,
  withRollback,
} from "@/adapters/db/testing";
import { getPublicMenuShareData } from "./share";

const { db, close } = createTestDb();
afterAll(close);

it("solo entrega identidad de comercios activos con sucursales publicadas", () =>
  withRollback(db, async (tx) => {
    const merchant = await insertMerchant(tx, "Café del centro");
    const code = merchant.publicCode!;
    expect(await getPublicMenuShareData(tx as never, "invalido")).toEqual({
      kind: "missing",
    });
    expect(await getPublicMenuShareData(tx as never, code)).toEqual({
      kind: "unavailable",
    });
    await tx
      .update(branches)
      .set({ menuPublishedAt: new Date() })
      .where(eq(branches.merchantId, merchant.id));
    expect(await getPublicMenuShareData(tx as never, code)).toMatchObject({
      kind: "published",
      name: "Café del centro",
      catalogKind: "menu",
    });
    await tx
      .update(branches)
      .set({ menuPublishedAt: null })
      .where(eq(branches.merchantId, merchant.id));
    expect(await getPublicMenuShareData(tx as never, code)).toEqual({
      kind: "unavailable",
    });
    await tx
      .update(branches)
      .set({ menuPublishedAt: new Date() })
      .where(eq(branches.merchantId, merchant.id));
    await tx
      .update(branches)
      .set({ disabledAt: new Date() })
      .where(eq(branches.merchantId, merchant.id));
    expect(await getPublicMenuShareData(tx as never, code)).toEqual({
      kind: "unavailable",
    });
    await tx
      .update(merchants)
      .set({ disabledAt: new Date() })
      .where(eq(merchants.id, merchant.id));
    expect(await getPublicMenuShareData(tx as never, code)).toEqual({
      kind: "missing",
    });
  }));
