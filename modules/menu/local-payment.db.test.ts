import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import {
  branches,
  merchantPreferences,
  paymentLinks,
  payments,
} from "@/adapters/db/schema";
import {
  createTestDb,
  insertMerchant,
  withRollback,
} from "@/adapters/db/testing";
import { createMockPeyAdapter } from "@/adapters/pey/mock";
import {
  assignProductToBranch,
  createProduct,
  updateBranchOffer,
} from "@/modules/catalog/service";
import { checkoutRegisterSale } from "@/modules/register/checkout";
import {
  simulateLocalMenuPayment,
  simulateLocalMenuStep,
} from "./local-payment";
import { saveBranchPublication } from "./service";
import { getTrackedOrder } from "./tracking";

const { db, close } = createTestDb();
afterAll(close);

describe("pago simulado local del menú", () => {
  it("confirma una sola vez y avanza solo las etapas reales en orden", () =>
    withRollback(db, async (tx) => {
      const merchant = await insertMerchant(tx);
      const [branch] = await tx
        .select()
        .from(branches)
        .where(eq(branches.merchantId, merchant.id));
      await saveBranchPublication(tx as never, merchant.id, branch.id, {
        address: "",
        whatsappPhone: "",
        published: true,
        ordersPaused: false,
      });
      const product = await createProduct(tx as never, merchant.id, {
        name: "Café local",
        category: "Bebidas",
        description: null,
        basePriceCents: 4500,
        kind: "item",
      });
      if (!product.ok) throw new Error(product.error);
      await assignProductToBranch(
        tx as never,
        merchant.id,
        product.productId,
        branch.id,
      );
      await updateBranchOffer(
        tx as never,
        merchant.id,
        product.productId,
        branch.id,
        {
          availability: "available",
          priceCentsOverride: null,
          trackStock: false,
          visiblePublicly: true,
        },
      );
      const result = await checkoutRegisterSale(
        { db: tx as never, pey: createMockPeyAdapter() },
        {
          merchantId: merchant.id,
          branchId: branch.id,
          idempotencyKey: randomUUID(),
          lines: [
            { productId: product.productId, quantity: 1, unitPriceCents: 4500 },
          ],
          mode: "menu",
          whatsapp: "5512345678",
          customerName: "Ana",
          appUrl: "http://localhost:3101",
        },
      );
      if (!result.ok || !result.accessToken)
        throw new Error("No se creó el pedido sintético");
      const token = result.accessToken;
      const [link] = await tx
        .select()
        .from(paymentLinks)
        .where(eq(paymentLinks.chargeId, result.charge.id));
      await tx
        .update(paymentLinks)
        .set({ peyPaymentLinkId: "real-link" })
        .where(eq(paymentLinks.id, link.id));
      expect(await simulateLocalMenuPayment(tx as never, token)).toBe(false);
      await tx
        .update(paymentLinks)
        .set({ peyPaymentLinkId: link.peyPaymentLinkId })
        .where(eq(paymentLinks.id, link.id));
      await tx
        .update(paymentLinks)
        .set({ expiresAt: new Date(0) })
        .where(eq(paymentLinks.id, link.id));
      expect(await simulateLocalMenuPayment(tx as never, token)).toBe(false);
      await tx
        .update(paymentLinks)
        .set({ expiresAt: link.expiresAt })
        .where(eq(paymentLinks.id, link.id));
      expect(await simulateLocalMenuStep(tx as never, token, "preparing")).toBe(
        false,
      );
      expect(await simulateLocalMenuPayment(tx as never, token)).toBe(true);
      expect(await simulateLocalMenuPayment(tx as never, token)).toBe(true);
      expect(
        await tx
          .select()
          .from(payments)
          .where(eq(payments.paymentLinkId, link.id)),
      ).toHaveLength(1);
      expect(await getTrackedOrder(tx as never, token)).toMatchObject({
        paymentStatus: "paid",
        receivedCents: 4500,
        fulfillment: "confirmed",
      });
      expect(await simulateLocalMenuStep(tx as never, token, "delivered")).toBe(
        false,
      );
      await tx
        .insert(merchantPreferences)
        .values({ merchantId: merchant.id, publicCatalogKind: "catalog" })
        .onConflictDoUpdate({
          target: merchantPreferences.merchantId,
          set: { publicCatalogKind: "catalog" },
        });
      expect(await simulateLocalMenuStep(tx as never, token, "preparing")).toBe(
        false,
      );
      await tx
        .update(merchantPreferences)
        .set({ publicCatalogKind: "menu" })
        .where(eq(merchantPreferences.merchantId, merchant.id));
      expect(await simulateLocalMenuStep(tx as never, token, "preparing")).toBe(
        true,
      );
      expect(await simulateLocalMenuStep(tx as never, token, "ready")).toBe(
        true,
      );
      expect(await simulateLocalMenuStep(tx as never, token, "delivered")).toBe(
        true,
      );
      expect(await getTrackedOrder(tx as never, token)).toMatchObject({
        paymentStatus: "paid",
        fulfillment: "delivered",
      });
    }));
});
