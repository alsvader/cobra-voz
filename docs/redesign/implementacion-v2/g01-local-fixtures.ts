/**
 * F09 G01: snapshots solo en Supabase local. Crea tenants sintéticos nuevos,
 * nunca borra datos ni llama a Pey. Los fixtures quedan para revisión manual.
 * Ejecutar con `npx tsx docs/redesign/implementacion-v2/g01-local-fixtures.ts`.
 */
import { randomUUID } from "node:crypto";
import { chromium, type Page } from "playwright";
import { eq } from "drizzle-orm";
import { createDb } from "../../../adapters/db/create-db";
import { branches, charges, codiQrs, payments } from "../../../adapters/db/schema";
import { createTenant, type Tenant } from "../../../e2e/support/tenants";
import { assertLocalDatabase } from "../../../scripts/db/local-guard";

process.loadEnvFile(".env.local");
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl || process.env.NEXT_PUBLIC_APP_ENV !== "local") {
  throw new Error("El fixture requiere DATABASE_URL y entorno local.");
}
assertLocalDatabase(databaseUrl);
const baseUrl = "http://localhost:3101";
const output = process.env.G01_CAPTURE_OUTPUT ??
  "docs/redesign/implementacion-v2/evidence/G01/59a60bf/after";
const sizes = [[320, 800], [390, 844], [768, 1024], [1024, 768], [1440, 900]] as const;

async function capture(page: Page, tenant: Tenant, state: string) {
  await page.goto(`${baseUrl}/acceso`);
  await page.getByLabel("Correo electrónico").fill(tenant.email);
  await page.getByLabel("Contraseña").fill(tenant.password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await page.waitForURL("**/inicio");
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    await page.goto(`${baseUrl}/inicio`);
    await page.getByRole("heading", { name: "Cobros recibidos hoy" }).waitFor();
    await page.screenshot({
      path: `${output}/${width}-inicio-${state}-after.png`,
      fullPage: true,
    });
    const main = page.locator("main");
    await main.evaluate((element) => { element.scrollTop = element.scrollHeight; });
    await page.screenshot({
      path: `${output}/${width}-inicio-${state}-scroll-after.png`,
    });
    console.log(`${state} ${width}x${height}:`, (await page.getByRole("region", { name: "Cobros recibidos hoy" }).innerText()).replace(/\s+/g, " "));
  }
}

async function populate(tenant: Tenant) {
  if (!tenant.merchantId) throw new Error("Falta comercio sintetico.");
  const { db, close } = createDb(databaseUrl!, { max: 1 });
  try {
    const [branch] = await db.select({ id: branches.id }).from(branches)
      .where(eq(branches.merchantId, tenant.merchantId)).limit(1);
    if (!branch) throw new Error("Falta sucursal sintetica.");
    const now = new Date();
    for (const [commercial, received, minutesAgo] of [[15000, 1, 5], [2300, 2300, 30]] as const) {
      const [charge] = await db.insert(charges).values({
        merchantId: tenant.merchantId,
        branchId: branch.id,
        amountCents: commercial,
        idempotencyKey: randomUUID(),
      }).returning({ id: charges.id });
      const [qr] = await db.insert(codiQrs).values({
        chargeId: charge.id,
        peyQrId: `fixture-only-${randomUUID()}`,
        numRef: Math.floor(Math.random() * 1_000_000),
        qrPayload: "fixture-only-not-a-payable-qr",
        expiresAt: new Date(now.getTime() + 3_600_000),
      }).returning({ id: codiQrs.id });
      const paidAt = new Date(now.getTime() - minutesAgo * 60_000);
      const [payment] = await db.insert(payments).values({
        codiQrId: qr.id,
        provider: "fixture-only",
        providerTransactionId: `fixture-only-${randomUUID()}`,
        amountCents: received,
        reconciliationStatus: "reconciled",
        evidenceSource: "webhook",
        paidAt,
        reconciledAt: paidAt,
      }).returning({ id: payments.id });
      await db.update(charges).set({ status: "paid", paidPaymentId: payment.id })
        .where(eq(charges.id, charge.id));
    }
    await db.insert(charges).values({
      merchantId: tenant.merchantId,
      branchId: branch.id,
      amountCents: 3400,
      idempotencyKey: randomUUID(),
      collectionMethod: "qr",
    });
    if (process.argv.includes("--older-unconfirmed")) {
      await db.insert(charges).values({
        merchantId: tenant.merchantId,
        branchId: branch.id,
        amountCents: 1200,
        idempotencyKey: randomUUID(),
        collectionMethod: "qr",
        status: "qr_uncertain",
        createdAt: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1_000),
      });
    }
  } finally {
    await close();
  }
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  try {
    if (!process.argv.includes("--populated-only")) {
      const empty = await createTenant({ label: "F09 G01 Vacio" });
      const emptyContext = await browser.newContext({ locale: "es-MX", deviceScaleFactor: 1 });
      await capture(await emptyContext.newPage(), empty, "empty");
      await emptyContext.close();
    }
    const olderUnconfirmed = process.argv.includes("--older-unconfirmed");
    const populated = await createTenant({
      label: olderUnconfirmed ? "F09 G01 Sin confirmar" : "F09 G01 Poblado",
    });
    await populate(populated);
    const populatedContext = await browser.newContext({ locale: "es-MX", deviceScaleFactor: 1 });
    await capture(
      await populatedContext.newPage(),
      populated,
      olderUnconfirmed ? "older-unconfirmed" : "populated",
    );
    await populatedContext.close();
    console.log("Fixtures locales persistentes creados; no se borraron tenants.");
  } finally {
    await browser.close();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
