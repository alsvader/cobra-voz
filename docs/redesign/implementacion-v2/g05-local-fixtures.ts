/**
 * F09 G05: tenant sintético nuevo solo en Supabase local. Crea datos con los
 * servicios reales del catálogo, nunca borra ni toca el comercio demo.
 * Ejecutar con
 * `npx tsx --conditions react-server docs/redesign/implementacion-v2/g05-local-fixtures.ts`.
 * Las credenciales quedan en /tmp/g05-fixture.json (fuera del repo).
 * Con `G05_FIXTURE=amplio` crea «G05 Catálogo amplio» (150 productos en 10
 * categorías) para medir volumen; credenciales en /tmp/g05-fixture-amplio.json.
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
  setProductArchived,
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
  {
    name: "Café de olla",
    category: "Bebidas",
    description: "Café con piloncillo y canela.",
    basePriceCents: 4200,
    kind: "item",
    photo: "#8A5A3B",
    offers: [
      { branch: "principal", trackStock: true, stock: 30 },
      { branch: "norte", priceCentsOverride: 4500 },
    ],
  },
  {
    name: "Concha de vainilla",
    category: "Pan dulce",
    description: null,
    basePriceCents: 1850,
    kind: "item",
    photo: "#E3B873",
    offers: [{ branch: "principal", trackStock: true, stock: 0, soldOut: true }],
  },
  {
    name: "Chocolate caliente con malvaviscos y canela",
    category: "Bebidas",
    description: "Nombre largo para probar el reflow.",
    basePriceCents: 5500,
    kind: "item",
    offers: [{ branch: "principal", hidden: true }],
  },
  {
    name: "Paquete desayuno",
    category: "Paquetes",
    description: "Café de olla y concha.",
    basePriceCents: 8900,
    kind: "bundle",
    offers: [{ branch: "principal" }, { branch: "norte", trackStock: true, stock: 6 }],
  },
  {
    name: "Galleta de avena",
    category: "Pan dulce",
    description: null,
    basePriceCents: 2500,
    kind: "item",
    photo: "#C9A27E",
    offers: [],
  },
  {
    name: "Té verde archivado",
    category: "Bebidas",
    description: null,
    basePriceCents: 3000,
    kind: "item",
    offers: [],
    archived: true,
  },
];

const wide = process.env.G05_FIXTURE === "amplio";
const merchantName = wide ? "G05 Catálogo amplio" : "G05 Catálogo";
const palette = ["#8A5A3B", "#E3B873", "#C9A27E", "#6B8F71", "#B5654A"];

function volumeSeeds(): Seed[] {
  const families: [string, string[]][] = [
    ["Bebidas calientes", ["Café americano", "Capuchino", "Latte", "Moka", "Chocolate", "Té chai", "Café de olla"]],
    ["Bebidas frías", ["Frappé", "Limonada", "Agua de jamaica", "Horchata", "Té helado", "Smoothie"]],
    ["Pan dulce", ["Concha", "Cuerno", "Oreja", "Polvorón", "Dona", "Rol de canela"]],
    ["Postres", ["Pastel de chocolate", "Pay de queso", "Flan", "Brownie", "Tres leches"]],
    ["Desayunos", ["Chilaquiles", "Molletes", "Huevos al gusto", "Hotcakes", "Enfrijoladas"]],
    ["Sándwiches", ["Sándwich de pavo", "Panini caprese", "Torta de jamón", "Cuernito relleno"]],
    ["Ensaladas", ["Ensalada César", "Ensalada griega", "Ensalada de pollo"]],
    ["Galletas", ["Galleta de avena", "Galleta de chispas", "Galleta de nuez"]],
    ["Paquetes", ["Paquete desayuno", "Paquete oficina", "Paquete merienda"]],
    ["Temporada", ["Rosca de reyes", "Pan de muerto", "Ponche navideño"]],
  ];
  const sizes = ["chico", "mediano", "grande", "familiar", "para compartir"];
  const out: Seed[] = [];
  let index = 0;
  while (out.length < 150) {
    for (const [category, names] of families) {
      for (const base of names) {
        if (out.length >= 150) break;
        const size = sizes[Math.floor(index / 50) % sizes.length];
        const name = index < 50 ? base : `${base} ${size}`;
        index += 1;
        if (out.some((seed) => seed.name === name)) continue;
        const offers: Offer[] =
          index % 7 === 0
            ? []
            : index % 3 === 0
              ? [{ branch: "principal", trackStock: true, stock: index % 40 }, { branch: "norte" }]
              : [{ branch: "principal" }];
        out.push({
          name,
          category,
          description: null,
          basePriceCents: 1500 + ((index * 750) % 15000),
          kind: category === "Paquetes" ? "bundle" : "item",
          photo: index % 4 === 0 ? undefined : palette[index % palette.length],
          offers,
        });
      }
    }
  }
  return out;
}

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

    for (const seed of wide ? volumeSeeds() : seeds) {
      const { photo, offers, archived, ...input } = seed;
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
      if (archived) await setProductArchived(db, merchantId, productId, true);
    }
  } finally {
    await close();
    await browser?.close();
  }

  writeFileSync(
    wide ? "/tmp/g05-fixture-amplio.json" : "/tmp/g05-fixture.json",
    JSON.stringify({ email: tenant.email, password: tenant.password, merchantId }, null, 2),
  );
  console.log(`Tenant G05 creado: ${tenant.email} (merchant ${merchantId})`);
}

void main();
