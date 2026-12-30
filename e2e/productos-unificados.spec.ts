import { eq } from "drizzle-orm";
import { createDb } from "../adapters/db/create-db";
import {
  branchOffers,
  branches,
  productCategories,
  productCreationRequests,
  products,
  stockAdjustments,
} from "../adapters/db/schema";
import { createProduct } from "../modules/catalog/service";
import { assertLocalDatabase } from "../scripts/db/local-guard";
import { expect, signIn, test } from "./support/fixtures";

for (const viewport of [
  { name: "móvil", width: 390, height: 844 },
  { name: "escritorio", width: 1440, height: 900 },
]) {
  test(`alta, error recuperable y consulta por sucursal en ${viewport.name}`, async ({
    page,
    tenant,
  }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({
      width: viewport.width,
      height: viewport.height,
    });
    const url = process.env.DATABASE_URL!;
    assertLocalDatabase(url);
    const { db, close } = createDb(url, { max: 2 });
    const merchantId = tenant.merchantId!;
    try {
      await db.insert(branches).values({ merchantId, name: "Norte" });
      const old = await createProduct(db, merchantId, {
        name: "Nombre ocupado",
        category: "Existentes",
        description: null,
        basePriceCents: 1000,
        kind: "item",
      });
      if (!old.ok) throw new Error(old.error);
      await signIn(page, tenant);
      await page.goto("/productos/nuevo");
      await expect(
        page.getByRole("checkbox", { name: "Principal" }),
      ).toBeChecked();
      await page.getByLabel("Nombre", { exact: true }).fill("Nombre ocupado");
      await page.getByLabel("Categoría", { exact: true }).fill("Café");
      await page.getByLabel(/Descripción/).fill("Con leche");
      await page.getByLabel("Precio base").fill("50");
      await page.getByLabel("Tipo").selectOption("bundle");
      const center = page
        .locator("div")
        .filter({
          has: page.getByRole("checkbox", { name: "Principal", exact: true }),
        })
        .filter({ has: page.getByLabel("Existencia inicial de Principal") })
        .last();
      await center.getByLabel("Contar unidades").check();
      await page.getByLabel("Existencia inicial de Principal").fill("12");
      await center.getByLabel("Visible en el menú público").check();
      await page.getByRole("checkbox", { name: "Norte", exact: true }).check();
      await page.getByRole("button", { name: "Crear producto" }).click();
      await expect(
        page
          .getByRole("alert")
          .filter({ hasText: "Ya tienes un producto activo con ese nombre." }),
      ).toContainText("Ya tienes un producto activo con ese nombre.");
      await expect(
        page.getByLabel("Descripción", { exact: false }),
      ).toHaveValue("Con leche");
      await expect(
        page.getByLabel("Existencia inicial de Principal"),
      ).toHaveValue("12");
      await expect(
        page.getByRole("checkbox", { name: "Norte", exact: true }),
      ).toBeChecked();
      await page.getByLabel("Nombre", { exact: true }).fill("Café especial");
      await page.getByRole("button", { name: "Crear producto" }).click();
      await expect(page).toHaveURL(/\/productos\/[0-9a-f-]+$/);
      await expect(
        page.getByRole("heading", { name: "Sucursales y existencias" }),
      ).toBeVisible();
      await expect(
        page.getByText(/12 unidades físicas · 0 reservadas · 12 disponibles/),
      ).toBeVisible();
      await page.getByLabel("Ajuste", { exact: true }).fill("2");
      await page.getByLabel("Motivo", { exact: true }).fill("Entrega");
      await page.getByRole("button", { name: "Ajustar cantidad" }).click();
      await expect(
        page.getByText(/14 unidades físicas · 0 reservadas · 14 disponibles/),
      ).toBeVisible();
      await expect(page.getByText(/quedó 14 · Entrega/)).toBeVisible();
      await page.goto("/productos?vista=inventario");
      await expect(page).toHaveURL(/\/productos$/);
      const list =
        viewport.width < 1024
          ? page.getByRole("list", { name: "Productos" })
          : page.getByRole("table");
      await expect(list.getByText("Sin asignar")).toBeAttached();
      const unassigned =
        viewport.width < 1024
          ? list.getByRole("link", { name: /Nombre ocupado/ })
          : list.getByRole("row").filter({ hasText: "Nombre ocupado" });
      await expect(unassigned).toContainText("Precio base");
      await page.getByLabel("Filtrar existencias").selectOption("sin_asignar");
      await expect(page).toHaveURL(/existencias=sin_asignar/);
      await page.reload();
      await expect(page.getByLabel("Filtrar existencias")).toHaveValue(
        "sin_asignar",
      );
      await expect(list.getByText("Nombre ocupado")).toBeAttached();
      await expect(list.getByText("Café especial")).toHaveCount(0);
      const newProducts = await db
        .select()
        .from(products)
        .where(eq(products.merchantId, merchantId));
      expect(newProducts).toHaveLength(2);
      const newOffers = await db
        .select()
        .from(branchOffers)
        .where(eq(branchOffers.merchantId, merchantId));
      expect(newOffers).toHaveLength(2);
      expect(
        newOffers
          .filter((offer) => offer.trackStock)
          .map((offer) => [offer.quantityOnHand, offer.visiblePublicly]),
      ).toEqual([[14, true]]);
      expect(
        newOffers
          .filter((offer) => !offer.trackStock)
          .map((offer) => [offer.quantityOnHand, offer.visiblePublicly]),
      ).toEqual([[null, false]]);
    } finally {
      await db
        .delete(productCreationRequests)
        .where(eq(productCreationRequests.merchantId, merchantId));
      await db
        .delete(stockAdjustments)
        .where(eq(stockAdjustments.merchantId, merchantId));
      await db
        .delete(branchOffers)
        .where(eq(branchOffers.merchantId, merchantId));
      await db.delete(products).where(eq(products.merchantId, merchantId));
      await db
        .delete(productCategories)
        .where(eq(productCategories.merchantId, merchantId));
      await close();
    }
  });
}
