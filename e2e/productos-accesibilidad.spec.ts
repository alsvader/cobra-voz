import { mkdir } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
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
import {
  createProduct,
  createProductWithBranches,
} from "../modules/catalog/service";
import { assertLocalDatabase } from "../scripts/db/local-guard";
import { expect, signIn, test } from "./support/fixtures";
import type { Page, TestInfo } from "@playwright/test";

type AxeResult = {
  violations: {
    id: string;
    impact: string;
    description: string;
    nodes: { target: string[] }[];
  }[];
};
async function checkPage(page: Page, testInfo: TestInfo, surface: string) {
  await page.evaluate(() => document.fonts.ready);
  await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
  const result = await page.evaluate(async () => {
    const axe = (
      window as unknown as {
        axe: {
          run: (element: Document, options: object) => Promise<AxeResult>;
        };
      }
    ).axe;
    return axe.run(document, {
      runOnly: {
        type: "tag",
        values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
      },
    });
  });
  const folder = process.env.COBRAVOZ_QA_DIR ?? testInfo.outputDir;
  await mkdir(folder, { recursive: true });
  await page.screenshot({
    path: path.join(folder, `${testInfo.project.name}-${surface}.png`),
    fullPage: true,
    animations: "disabled",
  });
  expect(result.violations, JSON.stringify(result.violations, null, 2)).toEqual(
    [],
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
}

test("productos: contraste, semántica, teclado y composición", async ({
  page,
  tenant,
}, testInfo) => {
  test.setTimeout(120_000);
  const url = process.env.DATABASE_URL!;
  assertLocalDatabase(url);
  const { db, close } = createDb(url, { max: 2 });
  const merchantId = tenant.merchantId!;
  try {
    const [branch] = await db
      .select()
      .from(branches)
      .where(eq(branches.merchantId, merchantId));
    await db.insert(branches).values({ merchantId, name: "Sucursal Norte" });
    const product = await createProductWithBranches(
      db,
      merchantId,
      tenant.userId,
      randomUUID(),
      {
        name: "Café especial de la casa",
        category: "Bebidas",
        description: "Una descripción de prueba para revisar la ficha.",
        basePriceCents: 5500,
        kind: "item",
      },
      [
        {
          branchId: branch.id,
          trackStock: true,
          quantityOnHand: 12,
          visiblePublicly: true,
        },
      ],
    );
    if (!product.ok) throw new Error(product.error);
    await db
      .update(branchOffers)
      .set({ quantityReserved: 2 })
      .where(eq(branchOffers.productId, product.productId));
    const unassigned = await createProduct(db, merchantId, {
      name: "Paquete sin asignar",
      category: "Alimentos",
      description: null,
      basePriceCents: 12000,
      kind: "bundle",
    });
    if (!unassigned.ok) throw new Error(unassigned.error);
    await signIn(page, tenant);
    await page.goto("/productos");
    await expect(
      page.getByRole("heading", { name: "Productos", exact: true }),
    ).toBeVisible();
    await checkPage(page, testInfo, "listado");
    if ((page.viewportSize()?.width ?? 0) < 1024) {
      const name = page
        .getByRole("list", { name: "Productos" })
        .getByText("Café especial de la casa", { exact: true });
      const bounds = await name.boundingBox();
      expect(bounds?.width).toBeGreaterThan(80);
    }
    await page.getByRole("searchbox", { name: "Buscar productos" }).focus();
    await page.keyboard.type("Café");
    await expect(
      page
        .locator("a:visible")
        .filter({ hasText: "Café especial de la casa" })
        .first(),
    ).toBeVisible();
    await page.keyboard.press("Tab");
    expect(
      await page.evaluate(
        () =>
          document.activeElement !== document.body &&
          !!document.activeElement?.getBoundingClientRect().width,
      ),
    ).toBe(true);
    await page.goto("/productos/nuevo");
    await expect(
      page.getByRole("heading", { name: "Agregar producto" }),
    ).toBeVisible();
    await checkPage(page, testInfo, "alta");
    await page.getByRole("checkbox", { name: "Principal" }).focus();
    await page.keyboard.press("Space");
    await expect(
      page.getByRole("checkbox", { name: "Principal" }),
    ).not.toBeChecked();
    await page.keyboard.press("Space");
    await expect(
      page.getByRole("checkbox", { name: "Principal" }),
    ).toBeChecked();
    await page.getByRole("checkbox", { name: "Contar unidades" }).focus();
    await page.keyboard.press("Space");
    await expect(
      page.getByLabel("Existencia inicial de Principal"),
    ).toBeVisible();
    await expect(
      page.getByLabel("Existencia inicial de Principal"),
    ).toHaveAttribute("required", "");
    await expect(
      page.getByLabel("Existencia inicial de Principal"),
    ).toHaveAccessibleDescription(
      "Obligatoria. Escribe un número entero desde 0.",
    );
    await checkPage(page, testInfo, "alta-conteo");
    await page.goto(`/productos/${product.productId}`);
    await expect(
      page.getByRole("heading", { name: "Sucursales y existencias" }),
    ).toBeVisible();
    await expect(
      page.getByText(/12 unidades físicas · 2 reservadas · 10 disponibles/),
    ).toBeVisible();
    await checkPage(page, testInfo, "ficha");
    await page
      .getByRole("button", { name: "Sucursal Norte", exact: true })
      .focus();
    await page.keyboard.press("Enter");
    await expect(
      page.getByText("Este producto aún no se vende en esta sucursal."),
    ).toBeVisible();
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
