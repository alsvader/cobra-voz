import { and, eq, inArray } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { createDb } from "../adapters/db/create-db";
import {
  branchOffers,
  branches,
  menuManualPayments,
  merchants,
  productCategories,
  products,
  saleLines,
  saleOrders,
  stockAdjustments,
} from "../adapters/db/schema";
import {
  createProduct,
  assignProductToBranch,
  updateBranchOffer,
  adjustOfferStock,
} from "../modules/catalog/service";
import { releaseHeldReservation } from "../modules/register/reservation";
import { createManualMenuOrder } from "../modules/menu/manual-checkout";
import { recordManualMenuPayment } from "../modules/menu/manual-payments";
import { expect, signIn, test } from "./support/fixtures";
import { assertLocalDatabase } from "../scripts/db/local-guard";

test("pedido a domicilio con abonos manuales", async ({ page, tenant }) => {
  test.setTimeout(60_000);
  const url = process.env.DATABASE_URL!;
  assertLocalDatabase(url);
  const { db, close } = createDb(url, { max: 1 });
  const merchantId = tenant.merchantId!;
  try {
    const [branch] = await db
      .select()
      .from(branches)
      .where(eq(branches.merchantId, merchantId));
    const [merchant] = await db
      .update(merchants)
      .set({ whatsappPhone: "5511111111" })
      .where(eq(merchants.id, merchantId))
      .returning();
    await db
      .update(branches)
      .set({
        menuPublishedAt: new Date(),
        address: "Calle Centro",
        menuTransferEnabled: true,
        menuTransferInstructions: "Contacta al negocio para transferir",
      })
      .where(eq(branches.id, branch.id));
    const product = await createProduct(db, merchantId, {
      name: "Baguette",
      category: "Comida",
      description: null,
      basePriceCents: 100000,
      kind: "item",
    });
    if (!product.ok) throw new Error(product.error);
    await assignProductToBranch(db, merchantId, product.productId, branch.id);
    await updateBranchOffer(db, merchantId, product.productId, branch.id, {
      availability: "available",
      priceCentsOverride: null,
      trackStock: false,
      visiblePublicly: true,
    });
    await signIn(page, tenant);
    await page.goto("/productos/menu");
    // Un QR anterior sigue apuntando al mismo negocio y conserva el carrito.
    await page.evaluate(
      ({ code, branchId, productId }) => {
        localStorage.setItem(
          `cobravoz.carrito.${code}.${branchId}`,
          JSON.stringify({ [productId]: 2 }),
        );
      },
      {
        code: merchant.publicCode,
        branchId: branch.id,
        productId: product.productId,
      },
    );
    const oldUrl = `/m/${merchant.publicCode}?sucursal=${branch.id}&vista=pedido&ref=qr`;
    const legacyResponse = await page.request.get(oldUrl, { maxRedirects: 0 });
    expect(legacyResponse.status()).toBe(308);
    expect(legacyResponse.headers().location).toContain(
      `/m/${merchant.publicSlug}?sucursal=${branch.id}&vista=pedido&ref=qr`,
    );
    await page.goto(oldUrl);
    await expect(page).toHaveURL(new RegExp(`/m/${merchant.publicSlug}\\?`));
    // La interfaz debe recuperar las dos unidades y el subtotal, no solo
    // conservar la clave en localStorage.
    await expect(page.getByText(/Subtotal:\s*\$2,000\.00/)).toBeVisible();
    await page.goto(`/m/${merchant.publicSlug}/compras?sucursal=${branch.id}`);
    await page.getByRole("button", { name: "Abrir menú" }).click();
    await page.getByRole("link", { name: "Tu pedido (2)" }).click();
    await expect(page.getByText(/Subtotal:\s*\$2,000\.00/)).toBeVisible();
    await page.evaluate(
      ({ code, branchId }) =>
        localStorage.removeItem(`cobravoz.carrito.${code}.${branchId}`),
      { code: merchant.publicCode, branchId: branch.id },
    );
    await page.goto("/productos/menu");
    const percent = page.getByLabel("Anticipo sugerido (%)");
    const deliveryFee = page.getByLabel("Costo de entrega a domicilio (MXN)");
    // Anticipo y entrega son opcionales: vacíos se guardan como cero.
    await expect(percent).toHaveValue("");
    await expect(deliveryFee).toHaveValue("");
    await Promise.all([
      page.waitForResponse(
        (response) =>
          response.request().method() === "POST" &&
          response.url().includes("/productos/menu"),
      ),
      page.getByRole("button", { name: "Guardar negocio" }).click(),
    ]);
    await expect(page.getByRole("status")).toContainText(
      "Los cambios del negocio se guardaron correctamente.",
    );
    await expect(page.getByText("No se guardó")).toHaveCount(0);
    await percent.fill("50");
    await expect(deliveryFee).toHaveAttribute("type", "number");
    await deliveryFee.fill("80.25");
    await Promise.all([
      page.waitForResponse(
        (response) =>
          response.request().method() === "POST" &&
          response.url().includes("/productos/menu"),
      ),
      page.getByRole("button", { name: "Guardar negocio" }).click(),
    ]);
    await expect(page.getByRole("status")).toContainText(
      "Los cambios del negocio se guardaron correctamente.",
    );
    // El aviso vive en el formulario: ni error ni guardado en la URL.
    await expect(page).not.toHaveURL(/error=|guardado=/);
    await page.reload();
    await expect(
      page.getByText("Los cambios del negocio se guardaron correctamente."),
    ).not.toBeVisible();
    await expect(page.getByLabel("Anticipo sugerido (%)")).toHaveValue("50");
    await expect(deliveryFee).toHaveValue("80.25");
    await deliveryFee.fill("80");
    await page.getByRole("button", { name: "Guardar negocio" }).click();
    await expect(page.getByRole("status")).toContainText(
      "Los cambios del negocio se guardaron correctamente.",
    );
    const branchSettings = page.getByRole("region", {
      name: "Configuración por sucursal",
    });
    await branchSettings.getByLabel("Tiempo de apartado").fill("2");
    await branchSettings.getByLabel("Unidad de tiempo").selectOption("days");
    await branchSettings
      .getByLabel("Instrucciones de transferencia")
      .fill("Contacta al negocio para transferir");
    await expect(
      branchSettings.getByLabel("Instrucciones de transferencia"),
    ).toHaveJSProperty("tagName", "TEXTAREA");
    await Promise.all([
      page.waitForResponse(
        (response) =>
          response.request().method() === "POST" &&
          response.url().includes("/productos/menu"),
      ),
      branchSettings.getByRole("button", { name: "Guardar sucursal" }).click(),
    ]);
    await expect(branchSettings.getByRole("status")).toContainText(
      "Los cambios de la sucursal se guardaron correctamente.",
    );
    await expect(page).not.toHaveURL(/error=|guardado=|sucursal=/);
    await page.reload();
    await expect(branchSettings.getByLabel("Tiempo de apartado")).toHaveValue(
      "2",
    );
    await expect(branchSettings.getByLabel("Unidad de tiempo")).toHaveValue(
      "days",
    );
    const [otherBranch] = await db
      .insert(branches)
      .values({
        merchantId,
        name: "Sucursal Norte",
        menuPublishedAt: new Date(),
        address: "Calle Norte",
        menuCodiEnabled: false,
        menuCashEnabled: true,
        menuTransferEnabled: false,
        menuDeliveryEnabled: false,
      })
      .returning();
    await assignProductToBranch(
      db,
      merchantId,
      product.productId,
      otherBranch.id,
    );
    await updateBranchOffer(db, merchantId, product.productId, otherBranch.id, {
      availability: "available",
      priceCentsOverride: null,
      trackStock: false,
      visiblePublicly: true,
    });
    // La vista previa muestra el mismo formulario configurado sin emitir pedidos.
    await page.goto(`/productos/menu/vista?sucursal=${branch.id}`);
    await expect(
      page.getByText("Vista previa · No genera pedidos").first(),
    ).toBeVisible();
    const addPreview = page.getByRole("button", { name: "Agregar Baguette" });
    await addPreview.focus();
    await expect(addPreview).toBeFocused();
    await page.keyboard.press("Enter");
    const previewCart = page.getByRole("button", {
      name: /Ver pedido, 1 producto/,
    });
    await previewCart.focus();
    await page.keyboard.press("Enter");
    const previewName = page.getByLabel("Nombre", { exact: true });
    await expect(previewName).toBeVisible();
    await previewName.focus();
    await page.keyboard.press("Tab");
    await expect(page.getByLabel("WhatsApp")).toBeFocused();
    await expect(page.getByLabel("WhatsApp")).toBeVisible();
    await page.getByRole("button", { name: "Eliminar todos" }).click();
    const clearDialog = page.getByRole("alertdialog");
    await expect(clearDialog).toBeVisible();
    await expect(
      clearDialog.getByRole("button", { name: "Cancelar" }),
    ).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(clearDialog).not.toBeVisible();
    await expect(page.getByLabel("Nombre", { exact: true })).toBeVisible();
    await expect(
      page.getByLabel("Método de pago").locator("option"),
    ).toHaveText(["CoDi", "Efectivo", "Transferencia"]);
    await page.getByLabel("Modalidad de entrega").selectOption("delivery");
    await expect(page.getByText("Entrega: $80.00")).toBeVisible();
    await expect(page.getByText(/Anticipo sugerido \(50%\):/)).toContainText(
      "$540.00",
    );
    await expect(
      page.getByRole("button", { name: "Pagar con CoDi" }),
    ).toBeDisabled();
    const originalViewport = page.viewportSize();
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: width === 768 ? 1024 : 800 });
      await expect(page.getByLabel("Nombre", { exact: true })).toBeVisible();
      await expect(page.getByLabel("Método de pago")).toBeVisible();
      const fieldBox = await page.getByLabel("Método de pago").boundingBox();
      expect(
        fieldBox?.height,
        `Tamaño táctil a ${width}px`,
      ).toBeGreaterThanOrEqual(44);
      const overflow = await page.evaluate(() => {
        const main = document.querySelector("main");
        return Math.max(
          document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
          main ? main.scrollWidth - main.clientWidth : 0,
        );
      });
      expect(
        overflow,
        `Desbordamiento horizontal a ${width}px`,
      ).toBeLessThanOrEqual(1);
    }
    if (originalViewport) await page.setViewportSize(originalViewport);
    await page.goto(`/productos/menu/vista?sucursal=${otherBranch.id}`);
    await page.getByRole("button", { name: "Agregar Baguette" }).click();
    await page.getByRole("button", { name: /Ver pedido, 1 producto/ }).click();
    await expect(
      page.getByLabel("Método de pago").locator("option"),
    ).toHaveText(["Efectivo"]);
    await expect(
      page.getByLabel("Modalidad de entrega").locator("option"),
    ).toHaveText(["Pasar a recoger"]);
    await expect(
      page.getByRole("button", { name: "Registrar pedido" }),
    ).toBeDisabled();
    await page.goto(`/m/${merchant.publicCode}?sucursal=${otherBranch.id}`);
    await page.getByRole("button", { name: "Agregar Baguette" }).click();
    await page.getByRole("button", { name: /Ver pedido, 1 producto/ }).click();
    await expect(
      page.getByLabel("Método de pago").locator("option"),
    ).toHaveText(["Efectivo"]);
    await expect(
      page.getByLabel("Modalidad de entrega").locator("option"),
    ).toHaveText(["Pasar a recoger"]);
    await page.goto(`/m/${merchant.publicCode}?sucursal=${branch.id}`);
    await page.getByRole("button", { name: "Agregar Baguette" }).click();
    await page.getByRole("button", { name: /Ver pedido, 1 producto/ }).click();
    await expect(
      page.getByLabel("Método de pago").locator("option"),
    ).toHaveText(["CoDi", "Efectivo", "Transferencia"]);
    await expect(
      page.getByLabel("Modalidad de entrega").locator("option"),
    ).toHaveText(["Pasar a recoger", "Entrega a domicilio"]);
    await db
      .update(branches)
      .set({ menuPublishedAt: null })
      .where(eq(branches.id, otherBranch.id));
    await page.getByRole("button", { name: "Eliminar todos" }).click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Eliminar todos" })
      .click();
    await page.goto(`/m/${merchant.publicCode}`);
    await page.getByRole("button", { name: "Agregar Baguette" }).click();
    await page.getByRole("button", { name: /Ver pedido, 1 producto/ }).click();
    await page.getByLabel("Nombre", { exact: true }).fill("Ana");
    await page.getByLabel("WhatsApp").fill("5512345678");
    await page.getByLabel("Modalidad de entrega").selectOption("delivery");
    await page.getByLabel("Dirección de entrega").fill("Calle 42");
    await page.getByLabel("Método de pago").selectOption("transfer");
    await expect(
      page.getByText(/El inventario se apartará durante 2 días/),
    ).toBeVisible();
    await expect(
      page.getByText("Contacta al negocio para transferir"),
    ).toBeVisible();
    await expect(
      page.getByText(/Anticipo sugerido \(50%\): \$540.00/),
    ).toBeVisible();
    await page.getByRole("button", { name: "Registrar pedido" }).click();
    await expect(page).toHaveURL(/\/pedido\//);
    const manualTrackingUrl = page.url();
    const trackingMain = page.getByRole("main");
    await expect(trackingMain).toHaveAttribute("tabindex", "0");
    await trackingMain.focus();
    await expect(trackingMain).toBeFocused();
    await expect(
      page.getByText(/Instrucciones de transferencia: Contacta al negocio/),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Enviar pedido por WhatsApp" }),
    ).toHaveAttribute("href", /wa\.me/);
    await page.setViewportSize({ width: 1440, height: 900 });
    const orderStatus = page.getByRole("region", {
      name: "Estado del pago y pedido",
    });
    const share = orderStatus.getByRole("link", {
      name: "Enviar pedido por WhatsApp",
    });
    await expect(share).toHaveCSS("background-color", "rgb(37, 211, 102)");
    const shareBox = await share.boundingBox();
    const productsBox = await page
      .getByRole("region", { name: "Productos del pedido" })
      .boundingBox();
    expect(
      shareBox &&
        productsBox &&
        shareBox.y < productsBox.y + productsBox.height,
    ).toBeTruthy();
    await page.setViewportSize({ width: 393, height: 851 });
    await page.goto("/comandas");
    await page.getByRole("button", { name: /Por confirmar/ }).click();
    await page.mouse.move(0, 0);
    await expect(page.getByRole("button", { name: /Por confirmar/ })).toHaveCSS(
      "background-color",
      "rgb(16, 123, 117)",
    );
    const ticket = page.locator("article:visible");
    const detailButton = ticket.getByRole("button", { name: "Ver detalle" });
    await detailButton.focus();
    await detailButton.press("Enter");
    const detail = page.getByRole("dialog", { name: "Detalle de comanda" });
    await expect(detail).toBeVisible();
    const detailBox = await detail.boundingBox();
    expect(detailBox && detailBox.width).toBeLessThanOrEqual(393);
    await expect(
      detail.getByRole("button", { name: "Cerrar detalle" }),
    ).toBeVisible();
    await expect
      .poll(() => detail.evaluate((el) => el.contains(document.activeElement)))
      .toBe(true);
    const whatsappButton = detail.getByRole("link", {
      name: "Compartir por WhatsApp",
    });
    await expect(whatsappButton).toHaveCSS(
      "background-color",
      "rgb(37, 211, 102)",
    );
    await expect(whatsappButton).toHaveCSS("color", "rgb(255, 255, 255)");
    await expect(whatsappButton.locator("svg")).toBeVisible();
    await expect(whatsappButton).toHaveAttribute("target", "_blank");
    await expect(whatsappButton).toHaveAttribute("rel", "noopener noreferrer");
    await page.context().route("https://wa.me/**", (route) => route.abort());
    const popupPromise = page.waitForEvent("popup");
    await whatsappButton.click();
    const whatsappTab = await popupPromise;
    await whatsappTab.close();
    await page.context().unroute("https://wa.me/**");
    await expect(detail).toBeVisible();
    await expect(
      detail.getByText("Nombre: Ana", { exact: true }),
    ).toBeVisible();
    await expect(
      detail.getByText(/Entrega a domicilio: Calle 42/),
    ).toBeVisible();
    const paymentInput = detail.getByLabel("Importe recibido");
    const registerPayment = detail.getByRole("button", {
      name: "Registrar pago",
    });
    await expect(registerPayment).toBeDisabled();
    await paymentInput.fill("abc");
    await expect(paymentInput).toHaveValue("");
    await paymentInput.fill("12,50");
    await expect(paymentInput).toHaveValue("12.50");
    await expect(registerPayment).toBeEnabled();
    await paymentInput.fill("");
    await expect(registerPayment).toBeDisabled();
    await paymentInput.fill("540");
    await detail.getByLabel("Método recibido").selectOption("transfer");
    await detail.getByRole("button", { name: "Registrar pago" }).click();
    await expect(detail.getByLabel("Resumen del pago")).toContainText(
      /Falta:\s*\$540\.00/,
    );
    const pendingShare = decodeURIComponent(
      (await detail
        .getByRole("link", { name: "Compartir por WhatsApp" })
        .getAttribute("href")) ?? "",
    );
    expect(pendingShare).toContain("Estado: Por confirmar");
    expect(pendingShare).toContain("Saldo pendiente: $540.00");
    await page.keyboard.press("Escape");
    await expect(detail).not.toBeVisible();
    await expect(detailButton).toBeFocused();
    await detailButton.click();
    await expect(detail).toBeVisible();
    // El contenido del panel no cierra el diálogo; el fondo sí.
    await detail.getByRole("heading", { name: "Pedido", exact: true }).click();
    await expect(detail).toBeVisible();
    await page.mouse.click(5, 5);
    await expect(detail).not.toBeVisible();
    await expect(detailButton).toBeFocused();
    // Una tarjeta larga no debe desplazar la región horizontal fuera del viewport.
    await page.setViewportSize({ width: 1024, height: 900 });
    await page.locator("main").evaluate((main) => {
      main.scrollTop = 0;
    });
    const board = page.getByRole("region", { name: "Tablero de comandas" });
    const boardBox = await board.boundingBox();
    expect(boardBox && boardBox.y + boardBox.height).toBeLessThanOrEqual(900);
    const mainBox = await page.locator("main").boundingBox();
    expect(boardBox && mainBox).toBeTruthy();
    expect(
      Math.abs(boardBox!.y + boardBox!.height - mainBox!.y - mainBox!.height),
    ).toBeLessThanOrEqual(1);
    await page.setViewportSize({ width: 1440, height: 900 });
    const desktopBoardBox = await board.boundingBox();
    const desktopMainBox = await page.locator("main").boundingBox();
    expect(desktopBoardBox && desktopMainBox).toBeTruthy();
    expect(
      Math.abs(
        desktopBoardBox!.y +
          desktopBoardBox!.height -
          desktopMainBox!.y -
          desktopMainBox!.height,
      ),
    ).toBeLessThanOrEqual(1);
    // Solo la columna que desborda debe ofrecer desplazamiento vertical.
    const overflowOrderIds: string[] = [];
    for (let index = 0; index < 6; index++) {
      const extra = await createManualMenuOrder(db, {
        merchantId,
        branchId: branch.id,
        idempotencyKey: randomUUID(),
        whatsapp: "5512345678",
        customerName: "Prueba",
        lines: [
          { productId: product.productId, quantity: 1, unitPriceCents: 100000 },
        ],
        paymentMethod: "cash",
        deliveryMethod: "pickup",
        deliveryAddress: null,
      });
      if (!extra.ok) throw new Error("No se pudo crear comanda de prueba");
      overflowOrderIds.push(extra.id);
    }
    await page.reload();
    const pendingColumn = page.locator('[data-column-scroll="pending"]');
    const emptyColumn = page.locator('[data-column-scroll="preparing"]');
    await expect(pendingColumn).toHaveAttribute("data-overflow", "true");
    await expect(emptyColumn).toHaveAttribute("data-overflow", "false");
    await expect(pendingColumn).toHaveCSS("scrollbar-width", "none");
    await expect
      .poll(() =>
        pendingColumn.evaluate(
          (el) => getComputedStyle(el, "::-webkit-scrollbar").width,
        ),
      )
      .toBe("0px");
    await expect(pendingColumn).toHaveAttribute("tabindex", "0");
    await expect(emptyColumn).not.toHaveAttribute("tabindex", "0");
    const scrollbar = board.getByRole("scrollbar", {
      name: "Desplazamiento vertical: Por confirmar",
    });
    await expect(scrollbar).toBeVisible();
    await expect(
      board.getByRole("scrollbar", {
        name: "Desplazamiento vertical: En preparación",
      }),
    ).toHaveCount(0);
    const heading = board.getByRole("heading", { name: /Por confirmar/ });
    const headingTop = (await heading.boundingBox())!.y;
    await scrollbar.focus();
    await page.keyboard.press("End");
    await expect
      .poll(() => pendingColumn.evaluate((el) => el.scrollTop))
      .toBeGreaterThan(0);
    await scrollbar.press("Home");
    await expect
      .poll(() => pendingColumn.evaluate((el) => el.scrollTop))
      .toBe(0);
    const thumbBox = (await scrollbar.locator("div").boundingBox())!;
    await page.mouse.move(
      thumbBox.x + thumbBox.width / 2,
      thumbBox.y + thumbBox.height / 2,
    );
    await page.mouse.down();
    await page.mouse.move(
      thumbBox.x + thumbBox.width / 2,
      thumbBox.y + thumbBox.height / 2 + 120,
      { steps: 4 },
    );
    await page.mouse.up();
    await expect
      .poll(() => pendingColumn.evaluate((el) => el.scrollTop))
      .toBeGreaterThan(0);
    expect((await heading.boundingBox())!.y).toBe(headingTop);
    expect(await emptyColumn.evaluate((el) => el.scrollTop)).toBe(0);
    await scrollbar.press("Home");
    await expect
      .poll(() => pendingColumn.evaluate((el) => el.scrollTop))
      .toBe(0);
    const scrollbarBox = (await scrollbar.boundingBox())!;
    await page.mouse.click(
      scrollbarBox.x + scrollbarBox.width / 2,
      scrollbarBox.y + scrollbarBox.height - 4,
    );
    await expect
      .poll(() => pendingColumn.evaluate((el) => el.scrollTop))
      .toBeGreaterThan(0);
    await db
      .delete(saleLines)
      .where(inArray(saleLines.saleOrderId, overflowOrderIds));
    await db.delete(saleOrders).where(inArray(saleOrders.id, overflowOrderIds));
    await page.reload();
    await expect(pendingColumn).toHaveAttribute("data-overflow", "false");
    await expect(
      board.getByRole("scrollbar", {
        name: "Desplazamiento vertical: Por confirmar",
      }),
    ).toHaveCount(0);
    await page.setViewportSize({ width: 1024, height: 900 });
    await board.focus();
    await page.keyboard.press("ArrowRight");
    await expect
      .poll(() => board.evaluate((el) => el.scrollLeft))
      .toBeGreaterThan(0);
    await board.evaluate((el) => {
      el.scrollLeft = el.scrollWidth;
    });
    await expect(
      board.getByRole("heading", { name: /Entregadas/ }),
    ).toBeInViewport();
    await page.setViewportSize({ width: 393, height: 851 });
    await page.goto(manualTrackingUrl);
    await expect(
      page.getByRole("region", { name: "Productos del pedido" }),
    ).toContainText("Pagado: $540.00 · Falta: $540.00");
    await page.goto("/comandas");
    await page.getByRole("button", { name: /Por confirmar/ }).click();
    await ticket.getByRole("button", { name: "Confirmar pedido" }).click();
    await page.getByRole("button", { name: /Confirmadas/ }).click();
    await ticket.getByRole("button", { name: "Ver detalle" }).click();
    await expect(detail.getByLabel("Resumen del pago")).toContainText(
      /Falta:\s*\$540\.00/,
    );
    await detail.getByLabel("Importe recibido").fill("540");
    await detail.getByLabel("Método recibido").selectOption("cash");
    await detail.getByRole("button", { name: "Registrar pago" }).click();
    await expect(detail.getByLabel("Resumen del pago")).toContainText(
      /Falta:\s*\$0\.00/,
    );
    const confirmedShare = decodeURIComponent(
      (await detail
        .getByRole("link", { name: "Compartir por WhatsApp" })
        .getAttribute("href")) ?? "",
    );
    expect(confirmedShare).toContain("Estado: Confirmado");
    expect(confirmedShare).toContain("Saldo pendiente: $0.00");
    await page.goto(manualTrackingUrl);
    await expect(
      page.getByRole("region", { name: "Productos del pedido" }),
    ).toContainText("Pagado: $1,080.00 · Falta: $0.00");
    await expect(
      page.getByText("Pago confirmado", { exact: true }),
    ).toBeVisible();
    await page.goto("/comandas");
    await page.getByRole("button", { name: /Confirmadas/ }).click();
    await ticket.getByRole("button", { name: "Ver detalle" }).click();
    await detail.getByText("Ver abonos").click();
    const cashPayment = detail
      .getByRole("listitem")
      .filter({ hasText: "Efectivo" });
    await expect(cashPayment).toContainText("$540.00");
    await expect(cashPayment.locator("time")).toBeVisible();
    await detail.getByRole("button", { name: "Cerrar detalle" }).click();
    await expect(detail).not.toBeVisible();
    await expect(
      ticket.getByRole("button", { name: "Ver detalle" }),
    ).toBeFocused();
    const historicalOrder = await createManualMenuOrder(db, {
      merchantId,
      branchId: branch.id,
      idempotencyKey: randomUUID(),
      whatsapp: "5512345678",
      customerName: "Ana",
      lines: [
        { productId: product.productId, quantity: 1, unitPriceCents: 100000 },
      ],
      paymentMethod: "cash",
      deliveryMethod: "pickup",
      deliveryAddress: null,
    });
    if (!historicalOrder.ok)
      throw new Error("No se pudo crear pedido de prueba");
    for (let i = 0; i < 51; i++) {
      const result = await recordManualMenuPayment(db, {
        merchantId,
        branchId: branch.id,
        userId: tenant.userId,
        orderId: historicalOrder.id,
        idempotencyKey: randomUUID(),
        amountCents: 1,
        method: "cash",
      });
      if (!result.ok) throw new Error("No se pudo crear abono de prueba");
    }
    await page.goto("/ventas");
    await page.getByRole("link", { name: "Abonos más antiguos" }).click();
    await expect(page.getByLabel("Abonos manuales")).toContainText("$540.00");
    await expect(
      page.getByRole("link", { name: "Abonos más recientes" }),
    ).toBeVisible();
    await page.goto(`/m/${merchant.publicCode}`);
    await page.getByRole("button", { name: "Agregar Baguette" }).click();
    await page.getByRole("button", { name: /Ver pedido, 1 producto/ }).click();
    await page.getByLabel("Nombre", { exact: true }).fill("Ana");
    await page.getByLabel("WhatsApp").fill("5512345678");
    await page.getByRole("button", { name: "Pagar con CoDi" }).click();
    await expect(page).toHaveURL(/\/simulador/);
    await page.getByRole("button", { name: "Simular pago" }).click();
    await expect(page.getByText("Pago de prueba confirmado")).toBeVisible();
    await expect(page.getByText(/Estado del pedido:/)).toContainText(
      "Confirmado",
    );
    const codiOrder = (
      await db
        .select()
        .from(saleOrders)
        .where(eq(saleOrders.merchantId, merchantId))
    ).find((order) => order.paymentMethod === "codi");
    expect(codiOrder?.fulfillmentStatus).toBe("confirmed");
    await page.goto("/comandas");
    await page.getByRole("button", { name: /Confirmadas/ }).click();
    await page
      .locator("article:visible")
      .filter({
        hasText: `CV-${codiOrder!.chargeId!.slice(0, 8).toUpperCase()}`,
      })
      .getByRole("button", { name: "Ver detalle" })
      .click();
    await expect(
      detail.getByText("Nombre: Ana", { exact: true }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await updateBranchOffer(db, merchantId, product.productId, branch.id, {
      availability: "available",
      priceCentsOverride: null,
      trackStock: true,
      visiblePublicly: true,
    });
    await adjustOfferStock(db, {
      merchantId,
      branchId: branch.id,
      productId: product.productId,
      delta: 1,
      reason: "Inventario de prueba",
      userId: tenant.userId,
    });
    await page.goto(`/m/${merchant.publicCode}`);
    await page.getByRole("button", { name: "Agregar Baguette" }).click();
    await page.getByRole("button", { name: /Ver pedido, 1 producto/ }).click();
    await page.getByLabel("Nombre", { exact: true }).fill("Ana");
    await page.getByLabel("WhatsApp").fill("5512345678");
    await page.getByRole("button", { name: "Pagar con CoDi" }).click();
    await expect(page).toHaveURL(/\/simulador/);
    const token = new URL(page.url()).pathname.split("/")[2];
    const [lateOrder] = await db
      .select()
      .from(saleOrders)
      .where(eq(saleOrders.publicAccessToken, token));
    if (!lateOrder?.chargeId) throw new Error("No se encontró el cobro");
    await db.transaction((tx) =>
      releaseHeldReservation(tx, lateOrder.chargeId!),
    );
    await page.getByRole("button", { name: "Simular pago" }).click();
    await expect(
      page.getByText(/No se pudo aplicar la simulación/),
    ).toBeVisible();
    await page.goto("/comandas");
    await page.getByRole("button", { name: /Por confirmar/ }).click();
    const lateTicket = page.locator("article:visible").filter({
      hasText: `CV-${lateOrder.chargeId.slice(0, 8).toUpperCase()}`,
    });
    await expect(lateTicket.getByText("Pago en revisión")).toBeVisible();
    await lateTicket.getByRole("button", { name: "Confirmar pedido" }).click();
    await page.getByRole("button", { name: /Confirmadas/ }).click();
    const lateReference = `CV-${lateOrder.chargeId.slice(0, 8).toUpperCase()}`;
    const confirmedLate = page
      .locator("article:visible")
      .filter({ hasText: lateReference });
    await expect(confirmedLate).toBeVisible();
    await confirmedLate.getByRole("button", { name: "Ver detalle" }).click();
    page.once("dialog", (dialog) => dialog.accept());
    await detail.getByRole("button", { name: "Cancelar pedido" }).click();
    await expect(confirmedLate).toHaveCount(0);
    const [restored] = await db
      .select()
      .from(branchOffers)
      .where(
        and(
          eq(branchOffers.productId, product.productId),
          eq(branchOffers.branchId, branch.id),
        ),
      );
    expect(restored.quantityOnHand).toBe(1);
    await page.goto(`/m/${merchant.publicCode}`);
    await page.getByRole("button", { name: "Agregar Baguette" }).click();
    await page.getByRole("button", { name: /Ver pedido, 1 producto/ }).click();
    await page.getByLabel("Nombre", { exact: true }).fill("Ana");
    await page.getByLabel("WhatsApp").fill("5512345678");
    await page.getByLabel("Método de pago").selectOption("cash");
    await expect(
      page
        .locator("#pedido")
        .getByText("Paga en efectivo al recoger o recibir tu pedido."),
    ).toBeVisible();
    await page.getByRole("button", { name: "Registrar pedido" }).click();
    await expect(page).toHaveURL(/\/pedido\//);
    await expect(
      page
        .getByRole("region", { name: "Estado del pago y pedido" })
        .getByText("Paga en efectivo al recoger o recibir tu pedido."),
    ).toBeVisible();
    const cashTrackingUrl = page.url();
    const cashToken = new URL(cashTrackingUrl).pathname.split("/")[2];
    const [cashOrder] = await db
      .select()
      .from(saleOrders)
      .where(eq(saleOrders.publicAccessToken, cashToken));
    const [heldOffer] = await db
      .select()
      .from(branchOffers)
      .where(
        and(
          eq(branchOffers.productId, product.productId),
          eq(branchOffers.branchId, branch.id),
        ),
      );
    expect(cashOrder.reservationStatus).toBe("held");
    expect(heldOffer.quantityReserved).toBe(1);
    await db
      .update(saleOrders)
      .set({ reservationExpiresAt: new Date(Date.now() - 1000) })
      .where(eq(saleOrders.id, cashOrder.id));
    await page.reload();
    await expect(page.getByText(/El apartado venció/)).toBeVisible();
    const [expired] = await db
      .select()
      .from(branchOffers)
      .where(
        and(
          eq(branchOffers.productId, product.productId),
          eq(branchOffers.branchId, branch.id),
        ),
      );
    expect(expired.quantityReserved).toBe(0);
    expect(expired.quantityOnHand).toBe(1);
    await page.goto("/comandas");
    await page.getByRole("button", { name: /Por confirmar/ }).click();
    const expiredTicket = page
      .locator("article:visible")
      .filter({ hasText: `CV-${cashOrder.id.slice(0, 8).toUpperCase()}` });
    await expiredTicket.getByRole("button", { name: "Ver detalle" }).click();
    await detail.getByLabel("Importe recibido").fill("1000");
    await detail.getByRole("button", { name: "Registrar pago" }).click();
    await expect(
      expiredTicket.getByText("Pago tardío en revisión"),
    ).toBeVisible();
    await page.goto(cashTrackingUrl);
    await expect(
      page.getByText("Pago en revisión", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText(/El pago llegó después de vencer el apartado/),
    ).toBeVisible();
    await page.goto("/comandas");
    await page.getByRole("button", { name: /Por confirmar/ }).click();
    await expiredTicket
      .getByRole("button", { name: "Confirmar pedido" })
      .click();
    await page.getByRole("button", { name: /Confirmadas/ }).click();
    await expect(
      page
        .locator("article:visible")
        .filter({ hasText: `CV-${cashOrder.id.slice(0, 8).toUpperCase()}` }),
    ).toBeVisible();
    const [confirmedOffer] = await db
      .select()
      .from(branchOffers)
      .where(
        and(
          eq(branchOffers.productId, product.productId),
          eq(branchOffers.branchId, branch.id),
        ),
      );
    expect(confirmedOffer.quantityOnHand).toBe(0);
  } finally {
    const orders = await db
      .select({ id: saleOrders.id })
      .from(saleOrders)
      .where(eq(saleOrders.merchantId, merchantId));
    const ids = orders.map((order) => order.id);
    if (ids.length) {
      await db
        .delete(menuManualPayments)
        .where(inArray(menuManualPayments.saleOrderId, ids));
      await db.delete(saleLines).where(inArray(saleLines.saleOrderId, ids));
      await db.delete(saleOrders).where(inArray(saleOrders.id, ids));
    }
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
