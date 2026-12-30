import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { createDb } from "../adapters/db/create-db";
import {
  branchOffers,
  branches,
  merchants,
  productCategories,
  productCreationRequests,
  products,
  stockAdjustments,
} from "../adapters/db/schema";
import {
  createProduct,
  createProductWithBranches,
} from "../modules/catalog/service";
import { getPublicMenu, saveBranchPublication } from "../modules/menu/service";
import { assertLocalDatabase } from "../scripts/db/local-guard";
import { expect, signIn, test } from "./support/fixtures";
import type { Page } from "@playwright/test";

/** Sin desbordamiento horizontal: el requisito del PRD a cualquier ancho. */
async function expectNoHorizontalScroll(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
}

/** Grupo accesible de una sucursal dentro del alta. */
function branchGroup(page: Page, name: string) {
  return page.getByRole("group", { name: `Configuración de ${name}` });
}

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
      await expectNoHorizontalScroll(page);
      await expect(
        page.getByRole("checkbox", { name: "Principal" }),
      ).toBeChecked();
      // La sucursal activa hereda el precio base hasta que se elige otro modo.
      await expect(
        branchGroup(page, "Principal").getByRole("checkbox", {
          name: "Usar el precio de venta",
        }),
      ).toBeChecked();
      await expect(
        branchGroup(page, "Principal").getByLabel("Precio de esta sucursal"),
      ).toHaveCount(0);
      await page.getByLabel("Nombre", { exact: true }).fill("Nombre ocupado");
      await page.getByLabel("Categoría", { exact: true }).fill("Café");
      await page.getByLabel(/Descripción/).fill("Con leche");
      await page.getByLabel("Precio de venta", { exact: true }).fill("50");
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
      // Un precio propio inválido bloquea el envío y señala la sucursal.
      await branchGroup(page, "Norte")
        .getByRole("checkbox", { name: "Usar el precio de venta" })
        .uncheck();
      await branchGroup(page, "Norte")
        .getByLabel("Precio de esta sucursal")
        .fill("0");
      await expect(
        page.getByRole("button", { name: "Crear producto" }),
      ).toBeDisabled();
      await expect(
        branchGroup(page, "Norte").getByText(
          "El precio de Norte debe ser mayor que $0.00.",
        ),
      ).toBeVisible();
      await branchGroup(page, "Norte")
        .getByLabel("Precio de esta sucursal")
        .fill("65.50");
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
      // El precio propio y el modo elegido sobreviven al error recuperable.
      await expect(
        branchGroup(page, "Norte").getByRole("checkbox", {
          name: "Usar el precio de venta",
        }),
      ).not.toBeChecked();
      await expect(
        branchGroup(page, "Norte").getByLabel("Precio de esta sucursal"),
      ).toHaveValue("65.50");
      await expect(
        branchGroup(page, "Principal").getByRole("checkbox", {
          name: "Usar el precio de venta",
        }),
      ).toBeChecked();
      await page.getByLabel("Nombre", { exact: true }).fill("Café especial");
      await page.getByRole("button", { name: "Crear producto" }).click();
      await expect(page).toHaveURL(/\/productos\/[0-9a-f-]+$/);
      await expectNoHorizontalScroll(page);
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
      await expect(unassigned).toContainText("Precio de venta");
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
      // Herencia frente a precio propio, tal como quedó en la base.
      expect(
        newOffers
          .map((offer) => [offer.trackStock, offer.priceCentsOverride])
          .sort(),
      ).toEqual([
        [false, 6550],
        [true, null],
      ]);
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

test("el alta captura el costo y la ficha muestra el margen por sucursal", async ({
  page,
  tenant,
}) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  const url = process.env.DATABASE_URL!;
  assertLocalDatabase(url);
  const { db, close } = createDb(url, { max: 2 });
  const merchantId = tenant.merchantId!;
  try {
    await db.insert(branches).values({ merchantId, name: "Norte" });
    await signIn(page, tenant);
    await page.goto("/productos/nuevo");
    await page.getByLabel("Nombre", { exact: true }).fill("Café con margen");
    await page.getByLabel("Categoría", { exact: true }).fill("Bebidas");
    await page.getByLabel("Precio de venta", { exact: true }).fill("50");
    // El costo es opcional; aquí sí se captura.
    await page.getByLabel(/^Precio de compra/).fill("30");
    // Norte con precio propio: mismo costo, otro margen.
    await page.getByRole("checkbox", { name: "Norte", exact: true }).check();
    await page
      .getByRole("group", { name: "Configuración de Norte" })
      .getByRole("checkbox", { name: "Usar el precio de venta" })
      .uncheck();
    await page
      .getByRole("group", { name: "Configuración de Norte" })
      .getByLabel("Precio de esta sucursal")
      .fill("65.50");
    await page.getByRole("button", { name: "Crear producto" }).click();
    await expect(page).toHaveURL(/\/productos\/[0-9a-f-]+$/);

    // Principal: cobra $50.00, cuesta $30.00, margen $20.00 (40 %).
    await expect(page.getByText("Cobra $50.00")).toBeVisible();
    await expect(page.getByText(/\$20\.00 \(40 %\)/)).toBeVisible();
    await expect(page.getByText(/\$35\.50 \(54 %\)/)).toBeHidden();

    // Norte: mismo costo, precio propio, margen distinto.
    await page.getByRole("button", { name: "Norte", exact: true }).click();
    await expect(page.getByText("Cobra $65.50")).toBeVisible();
    await expect(page.getByText(/\$35\.50 \(54 %\)/)).toBeVisible();
    await expect(page.getByText(/\$20\.00 \(40 %\)/)).toBeHidden();

    // El costo se guarda y no se confunde con el precio.
    const [product] = await db
      .select()
      .from(products)
      .where(eq(products.merchantId, merchantId));
    expect(product.costCents).toBe(3000);
    expect(product.basePriceCents).toBe(5000);

    // Persistió también al editar: el campo llega con el costo guardado.
    await expect(
      page.getByRole("textbox", { name: "Precio de compra", exact: true }),
    ).toHaveValue("30.00");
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

test("el costo nunca se muestra en el menú público", async ({ tenant }) => {
  test.setTimeout(90_000);
  const url = process.env.DATABASE_URL!;
  assertLocalDatabase(url);
  const { db, close } = createDb(url, { max: 2 });
  const merchantId = tenant.merchantId!;
  try {
    const [branch] = await db
      .select()
      .from(branches)
      .where(eq(branches.merchantId, merchantId));
    const created = await createProductWithBranches(
      db,
      merchantId,
      tenant.userId,
      randomUUID(),
      {
        name: "Producto con costo privado",
        category: "Bebidas",
        description: null,
        basePriceCents: 5500,
        kind: "item",
        costCents: 3000,
      },
      [
        {
          branchId: branch.id,
          trackStock: true,
          quantityOnHand: 10,
          visiblePublicly: true,
        },
      ],
    );
    if (!created.ok) throw new Error(created.error);
    await saveBranchPublication(db, merchantId, branch.id, {
      address: "Calle 1",
      whatsappPhone: "",
      published: true,
      ordersPaused: false,
    });
    const [merchant] = await db
      .select({ publicCode: merchants.publicCode })
      .from(merchants)
      .where(eq(merchants.id, merchantId));
    const menu = await getPublicMenu(db, merchant.publicCode!, branch.id);
    if (menu.kind !== "open") throw new Error("menú no publicado");
    // El menú público expone el precio de venta y nada del costo.
    expect(menu.offers[0]).toMatchObject({ priceCents: 5500 });
    expect(JSON.stringify(menu)).not.toContain("costCents");
    expect(JSON.stringify(menu)).not.toContain("3000");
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

test("el alta usa dos columnas desde 1024 px y una en móvil", async ({
  page,
  tenant,
}) => {
  test.setTimeout(60_000);
  await signIn(page, tenant);
  for (const viewport of [
    { name: "móvil", width: 390, height: 844, twoColumns: false },
    { name: "tableta", width: 768, height: 1024, twoColumns: false },
    { name: "escritorio", width: 1024, height: 768, twoColumns: true },
    { name: "escritorio ancho", width: 1440, height: 900, twoColumns: true },
  ]) {
    await page.setViewportSize({
      width: viewport.width,
      height: viewport.height,
    });
    await page.goto("/productos/nuevo");
    await expect(
      page.getByRole("heading", { name: "Agregar producto" }),
    ).toBeVisible();
    await expectNoHorizontalScroll(page);
    const boxes = await Promise.all(
      [
        page.getByRole("textbox", { name: "Nombre" }),
        page.getByRole("group", { name: "Configuración de Principal" }),
      ].map(async (locator) => {
        const box = await locator.boundingBox();
        if (!box) throw new Error("Elemento sin caja");
        return box;
      }),
    );
    const sideBySide = boxes[1].x >= boxes[0].x + boxes[0].width - 1;
    expect(
      sideBySide,
      `${viewport.name}: datos generales y sucursales ${sideBySide ? "lado a lado" : "apilados"}`,
    ).toBe(viewport.twoColumns);
    // El formulario aprovecha el ancho útil en vez de quedar en 576 px.
    const form = await page.locator("form").first().boundingBox();
    if (viewport.twoColumns)
      expect(form!.width).toBeGreaterThan(viewport.width * 0.5);
    // Sin scroll horizontal a zoom 200 % del texto.
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
    });
    await expectNoHorizontalScroll(page);
  }
});
