import { loadEnvFile } from "node:process";
import { mkdir, writeFile } from "node:fs/promises";
import { execSync } from "node:child_process";
import { and, eq, like } from "drizzle-orm";
import { chromium } from "playwright";

loadEnvFile(".env.local");

const { createTenant, deleteTenant } = await import(
  "../../../../e2e/support/tenants.ts"
);
const { createDb } = await import("../../../../adapters/db/create-db.ts");
const { branches, merchantPreferences, merchantUsers, merchants } = await import(
  "../../../../adapters/db/schema/merchants.ts"
);
const { counterQrs } = await import("../../../../adapters/db/schema/billing.ts");
const {
  branchOffers,
  productCategories,
  products,
  stockAdjustments,
} = await import("../../../../adapters/db/schema/catalog.ts");
const {
  adjustOfferStock,
  assignProductToBranch,
  createProduct,
  updateBranchOffer,
} = await import("../../../../modules/catalog/service.ts");
const { saveBranchPublication } = await import(
  "../../../../modules/menu/service.ts"
);

const base = process.env.CAPTURE_BASE ?? "http://localhost:3000";
const sha = execSync("git rev-parse --short HEAD", { encoding: "utf8" }).trim();
const outDir = new URL(`./gate/${sha}/`, import.meta.url);
await mkdir(outDir, { recursive: true });
const out = outDir.pathname;

const sizes = [
  [320, 800, "320"],
  [390, 844, "390"],
  [768, 1024, "768"],
  [1024, 768, "1024"],
  [1440, 900, "1440"],
];

const catalog = [
  {
    name: "Capuchino",
    category: "Bebidas",
    description: "Espresso con leche espumada.",
    basePriceCents: 5500,
    track: true,
    quantity: 48,
    soldOut: false,
  },
  {
    name: "Croissant",
    category: "Alimentos",
    description: "Croissant de mantequilla.",
    basePriceCents: 4500,
    track: true,
    quantity: 12,
    soldOut: false,
  },
  {
    name: "Americano",
    category: "Bebidas",
    description: null,
    basePriceCents: 3500,
    track: false,
    quantity: 0,
    soldOut: false,
  },
  {
    name: "Pastel de chocolate",
    category: "Postres",
    description: null,
    basePriceCents: 6500,
    track: true,
    quantity: 0,
    soldOut: true,
  },
];

function db() {
  return createDb(process.env.DATABASE_URL, { max: 1 });
}

async function seed(tenant) {
  const connection = db();
  try {
    const [branch] = await connection.db
      .select({ id: branches.id, publicCode: merchants.publicCode })
      .from(branches)
      .innerJoin(merchants, eq(merchants.id, branches.merchantId))
      .where(eq(branches.merchantId, tenant.merchantId))
      .limit(1);
    await connection.db
      .update(merchants)
      .set({ name: "Café Central" })
      .where(eq(merchants.id, tenant.merchantId));
    await connection.db
      .update(branches)
      .set({ name: "Centro" })
      .where(eq(branches.id, branch.id));

    const productIds = [];
    for (const item of catalog) {
      const created = await createProduct(connection.db, tenant.merchantId, {
        name: item.name,
        category: item.category,
        description: item.description,
        basePriceCents: item.basePriceCents,
        kind: "item",
      });
      if (!created.ok) throw new Error(`alta ${item.name}: ${created.error}`);
      const assigned = await assignProductToBranch(
        connection.db,
        tenant.merchantId,
        created.productId,
        branch.id,
      );
      if (!assigned.ok) throw new Error(`oferta ${item.name}: ${assigned.error}`);
      const patched = await updateBranchOffer(
        connection.db,
        tenant.merchantId,
        created.productId,
        branch.id,
        {
          availability: item.soldOut ? "sold_out" : "available",
          priceCentsOverride: null,
          trackStock: item.track,
          visiblePublicly: true,
        },
      );
      if (!patched.ok) throw new Error(`parche ${item.name}: ${patched.error}`);
      if (item.track && item.quantity > 0) {
        const adjusted = await adjustOfferStock(connection.db, {
          merchantId: tenant.merchantId,
          productId: created.productId,
          branchId: branch.id,
          delta: item.quantity,
          reason: "Conteo inicial de la evidencia visual",
          userId: tenant.userId,
        });
        if (!adjusted.ok) throw new Error(`stock ${item.name}: ${adjusted.error}`);
      }
      productIds.push(created.productId);
    }

    const published = await saveBranchPublication(
      connection.db,
      tenant.merchantId,
      branch.id,
      {
        address: "Av. Juárez 123, Centro",
        whatsappPhone: "5512345678",
        published: true,
        ordersPaused: false,
      },
    );
    if (!published.ok) throw new Error(`publicar: ${published.error}`);
    return { branchId: branch.id, publicCode: branch.publicCode, productId: productIds[0] };
  } finally {
    await connection.close();
  }
}

async function wipeCatalog(merchantId) {
  const connection = db();
  try {
    const offerRows = await connection.db
      .select({ id: branchOffers.id })
      .from(branchOffers)
      .where(eq(branchOffers.merchantId, merchantId));
    await connection.db
      .delete(counterQrs)
      .where(eq(counterQrs.merchantId, merchantId));
    const offerIds = offerRows.map((row) => row.id);
    if (offerIds.length > 0) {
      const { inArray } = await import("drizzle-orm");
      await connection.db
        .delete(stockAdjustments)
        .where(inArray(stockAdjustments.branchOfferId, offerIds));
    }
    await connection.db
      .delete(branchOffers)
      .where(eq(branchOffers.merchantId, merchantId));
    await connection.db.delete(products).where(eq(products.merchantId, merchantId));
    await connection.db
      .delete(productCategories)
      .where(eq(productCategories.merchantId, merchantId));
  } finally {
    await connection.close();
  }
}

async function shot(page, name) {
  await page.screenshot({ path: `${out}${name}.png` });
}

async function sweepStaleFixtures() {
  const connection = db();
  try {
    const stale = await connection.db
      .select({ id: merchants.id })
      .from(merchants)
      .where(
        and(
          eq(merchants.name, "Café Central"),
          like(merchants.peyBankAccountId, "e2e-acct-%"),
        ),
      );
    for (const row of stale) {
      await wipeCatalog(row.id);
      await connection.db
        .delete(merchantPreferences)
        .where(eq(merchantPreferences.merchantId, row.id));
      await connection.db
        .delete(merchantUsers)
        .where(eq(merchantUsers.merchantId, row.id));
      await connection.db.delete(branches).where(eq(branches.merchantId, row.id));
      await connection.db.delete(merchants).where(eq(merchants.id, row.id));
      console.log(`fixture previo borrado ${row.id}`);
    }
  } finally {
    await connection.close();
  }
}

await sweepStaleFixtures();

const browser = await chromium.launch();
const page = await browser.newPage();
let tenant;
try {
  tenant = await createTenant({ label: "Café Central" });
  const fixture = await seed(tenant);
  await page.goto(`${base}/acceso`);
  await page.getByLabel("Correo electrónico").fill(tenant.email);
  await page.getByLabel("Contraseña").fill(tenant.password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await page.waitForURL(/\/inicio$/);

  const surfaces = [
    ["inicio", "/inicio", "Cobros recibidos hoy"],
    ["cobro-confirmar", "/cobro/confirmar", "Importe comercial"],
    ["mostrador", "/mostrador", "Cobra en mostrador"],
    ["caja", "/caja", "Caja"],
    ["productos", "/productos", "Productos"],
    ["inventario", "/productos?vista=inventario", "Inventario"],
    ["categorias", "/productos/categorias", "Categorías"],
    ["alta", "/productos/nuevo", "Agregar producto"],
    ["ficha", `/productos/${fixture.productId}`, "Guardar ficha"],
    ["menu", "/productos/menu", "Publicado"],
    ["vista", `/productos/menu/vista?sucursal=${fixture.branchId}`, "No genera pedidos"],
    ["comandas", "/comandas", "Comandas"],
  ];

  for (const [width, height, size] of sizes) {
    await page.setViewportSize({ width, height });
    for (const [name, path, ready] of surfaces) {
      console.log(`captura ${size} ${name}`);
      await page.goto(`${base}${path}`);
      await page
        .getByText(ready)
        .locator("visible=true")
        .first()
        .waitFor({ timeout: 20000 });
      await shot(page, `${size}-${name}`);
    }
    await page.goto(`${base}/m/${fixture.publicCode}`);
    await page.getByRole("heading", { name: "Café Central" }).waitFor();
    await shot(page, `${size}-menu-publico`);
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${base}/m/${fixture.publicCode}`);
  await page.getByRole("button", { name: "Agregar Capuchino" }).click();
  await page.getByRole("button", { name: /Ver pedido/ }).click();
  await page.getByRole("button", { name: "Volver al menú" }).waitFor();
  await shot(page, "390-menu-publico-pedido");

  await page.goto(`${base}/inicio`);
  await page
    .getByRole("navigation", { name: "Principal" })
    .getByRole("button", { name: "Cobrar", exact: true })
    .click();
  await page.getByRole("dialog", { name: "Cobrar" }).waitFor();
  await shot(page, "390-inicio-cobrar");

  await writeFile(
    `${out}fixture.json`,
    JSON.stringify(
      {
        sha,
        base,
        merchant: "Café Central",
        branch: "Centro",
        capturedAt: new Date().toISOString(),
        note: "Fixture local. Sin cobro emitido. El badge de next dev, si aparece, no es de la UI.",
      },
      null,
      2,
    ),
  );
  console.log(`capturas en ${out}`);
} finally {
  await browser.close();
  if (tenant?.merchantId) {
    await wipeCatalog(tenant.merchantId);
    await deleteTenant(tenant);
  }
}
