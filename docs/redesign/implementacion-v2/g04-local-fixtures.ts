/**
 * Crea dos tenants sintéticos solo en Supabase local. Ejecutar con:
 * npx tsx --conditions react-server docs/redesign/implementacion-v2/g04-local-fixtures.ts
 * Credenciales fuera del repo: /tmp/g04-fixture.json.
 */
import { writeFileSync } from "node:fs";
import { eq } from "drizzle-orm";
import { chromium, type Browser } from "playwright";
import { createDb } from "../../../adapters/db/create-db";
import { merchants } from "../../../adapters/db/schema";
import { uploadProductPhoto } from "../../../adapters/storage/product-photos";
import {
  activateBranchForUser,
  findActiveBranchForUser,
  insertAdditionalBranch,
} from "../../../modules/branches/service";
import {
  adjustOfferStock,
  assignProductToBranch,
  createProduct,
  productPhotoKey,
  setProductPhoto,
  updateBranchOffer,
  type ProductInput,
} from "../../../modules/catalog/service";
import { createTenant } from "../../../e2e/support/tenants";
import { assertLocalDatabase } from "../../../scripts/db/local-guard";

process.loadEnvFile(".env.local");
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl || process.env.NEXT_PUBLIC_APP_ENV !== "local") {
  throw new Error("El fixture requiere DATABASE_URL y entorno local.");
}
assertLocalDatabase(databaseUrl);

type Offer = {
  branch: "principal" | "norte";
  priceCentsOverride?: number;
  trackStock?: boolean;
  stock?: number;
  soldOut?: boolean;
  hidden?: boolean;
};
type Seed = ProductInput & {
  photo?: string;
  offers: Offer[];
  archived?: boolean;
};

const seeds: Seed[] = [
  { name: "Capuchino", category: "Bebidas", description: null, basePriceCents: 5500, kind: "item", photo: "#8A5A3B", offers: [{ branch: "principal", trackStock: true, stock: 20 }, { branch: "norte", priceCentsOverride: 6000, trackStock: true, stock: 8 }] },
  { name: "Americano", category: "Bebidas", description: null, basePriceCents: 3500, kind: "item", offers: [{ branch: "principal" }, { branch: "norte", priceCentsOverride: 4000 }] },
  { name: "Té chai", category: "Bebidas", description: null, basePriceCents: 5000, kind: "item", photo: "#C9A27E", offers: [{ branch: "principal", trackStock: true, stock: 0, soldOut: true }, { branch: "norte" }] },
  { name: "Croissant", category: "Alimentos", description: null, basePriceCents: 4500, kind: "item", photo: "#E3B873", offers: [{ branch: "principal" }, { branch: "norte", priceCentsOverride: 4800 }] },
  { name: "Pastel de chocolate", category: "Alimentos", description: null, basePriceCents: 6500, kind: "item", offers: [{ branch: "principal", trackStock: true, stock: 4 }, { branch: "norte" }] },
  { name: "Sándwich de queso y verduras", category: "Alimentos", description: null, basePriceCents: 7500, kind: "item", photo: "#6B8F71", offers: [{ branch: "principal" }, { branch: "norte", priceCentsOverride: 8000 }] },
];
const merchantName = "G04 Caja";

let browser: Browser | null = null;

async function swatch(color: string): Promise<Uint8Array> {
  browser ??= await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 240, height: 240 } });
  try {
    await page.setContent(
      `<body style="margin:0"><div style="width:240px;height:240px;background:${color};display:flex;align-items:center;justify-content:center;font:600 20px sans-serif;color:#fff">Foto de prueba</div></body>`,
    );
    return new Uint8Array(await page.screenshot({ type: "png" }));
  } finally {
    await page.close();
  }
}

async function main() {
  const tenant = await createTenant({ label: merchantName });
  if (!tenant.merchantId) throw new Error("Falta comercio sintético.");
  const merchantId = tenant.merchantId;
  const { db, close } = createDb(databaseUrl!, { max: 1 });
  try {
    await db
      .update(merchants)
      .set({ name: merchantName })
      .where(eq(merchants.id, merchantId));
    const principal = await findActiveBranchForUser(db, tenant.userId, merchantId);
    const norte = await insertAdditionalBranch(db, {
      userId: tenant.userId,
      merchantId,
      name: "Norte",
    });
    if (!norte.ok) throw new Error(`Sucursal Norte: ${norte.error}`);
    await activateBranchForUser(db, tenant.userId, merchantId, principal.id);
    const branchIds = { principal: principal.id, norte: norte.branchId };

    for (const seed of seeds) {
      const { photo, offers, ...input } = seed;
      const created = await createProduct(db, merchantId, input);
      if (!created.ok) throw new Error(`${seed.name}: ${created.error}`);
      const productId = created.productId;
      if (photo) {
        const objectKey = productPhotoKey(merchantId, productId);
        const uploaded = await uploadProductPhoto({
          objectKey,
          bytes: await swatch(photo),
          contentType: "image/png",
        });
        if (!uploaded.ok) throw new Error(`Foto ${seed.name}: ${uploaded.error}`);
        await setProductPhoto(db, merchantId, productId, objectKey);
      }
      for (const offer of offers) {
        const branchId = branchIds[offer.branch];
        const assigned = await assignProductToBranch(db, merchantId, productId, branchId);
        if (!assigned.ok) throw new Error(`Oferta ${seed.name}: ${assigned.error}`);
        const patched = await updateBranchOffer(db, merchantId, productId, branchId, {
          availability: offer.soldOut ? "sold_out" : "available",
          priceCentsOverride: offer.priceCentsOverride ?? null,
          trackStock: offer.trackStock ?? false,
          visiblePublicly: !offer.hidden,
        });
        if (!patched.ok) throw new Error(`Oferta ${seed.name}: ${patched.error}`);
        if (offer.trackStock && offer.stock) {
          const adjusted = await adjustOfferStock(db, {
            merchantId,
            productId,
            branchId,
            delta: offer.stock,
            reason: "Inventario inicial",
            userId: tenant.userId,
          });
          if (!adjusted.ok) throw new Error(`Stock ${seed.name}: ${adjusted.error}`);
        }
      }
    }
  } finally {
    await close();
    await browser?.close();
  }

  const empty = await createTenant({ label: "G04 Caja vacío" });
  writeFileSync(
    "/tmp/g04-fixture.json",
    JSON.stringify({ populated: { email: tenant.email, password: tenant.password, merchantId }, empty: { email: empty.email, password: empty.password, merchantId: empty.merchantId } }, null, 2),
    { mode: 0o600 },
  );
  console.log("Fixtures G04 creados; credenciales en /tmp/g04-fixture.json");
}

void main();
