import { test, expect, signIn } from "./support/fixtures";
import { createDb } from "../adapters/db/create-db";
import {
  branchOffers,
  branches,
  products,
  productCategories,
} from "../adapters/db/schema";
import { eq } from "drizzle-orm";
import {
  createProduct,
  assignProductToBranch,
} from "../modules/catalog/service";

test("cobro en efectivo en móvil y escritorio", async ({ page, tenant }) => {
  test.setTimeout(60000);
  const { db, close } = createDb(process.env.DATABASE_URL!, { max: 1 });
  const mid = tenant.merchantId!;
  try {
    const [branch] = await db
      .select()
      .from(branches)
      .where(eq(branches.merchantId, mid));
    const product = await createProduct(db, mid, {
      name: "Comida de prueba",
      category: "Alimentos",
      description: null,
      basePriceCents: 35000,
      kind: "item",
    });
    if (!product.ok) throw new Error("No se creó producto");
    await assignProductToBranch(db, mid, product.productId, branch.id);
    await signIn(page, tenant);
    for (const [label, width, height] of [
      ["desktop", 1440, 900],
      ["mobile", 390, 844],
      ["small", 320, 568],
    ] as const) {
      await page.setViewportSize({ width, height });
      await page.goto("/caja");
      await page
        .getByRole("button", { name: "Agregar Comida de prueba" })
        .click();
      if (label !== "desktop")
        await page.getByRole("button", { name: /Ver venta/ }).click();
      await page
        .getByRole("complementary", { name: "Venta actual" })
        .getByRole("button", { name: "Cobrar", exact: true })
        .click();
      await expect(page.getByText("¿Cómo te pagan?")).toBeVisible();
      await page.getByRole("button", { name: "Efectivo", exact: true }).click();
      await page.getByLabel("Recibido").fill("100");
      await expect(
        page.getByText("El importe recibido debe cubrir el total."),
      ).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Confirmar pago en efectivo" }),
      ).toBeDisabled();
      await page.getByLabel("Recibido").fill("500");
      await expect(page.getByText("Cambio: $150.00")).toBeVisible();
      await page.route(
        "**/api/caja/efectivo",
        (route) =>
          route.fulfill({
            status: 201,
            contentType: "application/json",
            body: JSON.stringify({
              totalCents: 35000,
              tenderedCents: 50000,
              changeCents: 15000,
            }),
          }),
        { times: 1 },
      );
      await page
        .getByRole("button", { name: "Confirmar pago en efectivo" })
        .click();
      await expect(page.getByText("Pago registrado")).toBeVisible();
      await page.getByRole("button", { name: "Nueva venta" }).click();
      await expect(
        page.getByRole("button", { name: "Agregar Comida de prueba" }),
      ).toBeVisible();
      await page
        .getByRole("button", { name: "Agregar Comida de prueba" })
        .click();
      if (label !== "desktop")
        await page.getByRole("button", { name: /Ver venta/ }).click();
      await page
        .getByRole("complementary", { name: "Venta actual" })
        .getByRole("button", { name: "Cancelar venta" })
        .click();
      await page
        .getByRole("alertdialog")
        .getByRole("button", { name: "Cancelar venta" })
        .click();
    }
  } finally {
    await db.delete(branchOffers).where(eq(branchOffers.merchantId, mid));
    await db.delete(products).where(eq(products.merchantId, mid));
    await db
      .delete(productCategories)
      .where(eq(productCategories.merchantId, mid));
    await close();
  }
});
