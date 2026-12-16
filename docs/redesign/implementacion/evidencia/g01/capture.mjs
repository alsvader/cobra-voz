import { loadEnvFile } from "node:process";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";

loadEnvFile(".env.local");

const { createTenant, deleteTenant } = await import(
  "../../../../../e2e/support/tenants.ts"
);

const out = new URL(".", import.meta.url).pathname;
await mkdir(out, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage();
let tenant;

try {
  tenant = await createTenant({ label: "Café Central" });
  await page.goto("http://localhost:3000/acceso");
  await page.getByLabel("Correo electrónico").fill(tenant.email);
  await page.getByLabel("Contraseña").fill(tenant.password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await page.waitForURL(/\/inicio$/);

  const sizes = [
    [320, 800, "320"],
    [390, 844, "390"],
    [768, 1024, "768"],
    [1024, 768, "1024"],
    [1440, 900, "1440"],
  ];

  for (const [width, height, name] of sizes) {
    await page.setViewportSize({ width, height });
    await page.goto("http://localhost:3000/inicio");
    await page.getByText("Cobros recibidos hoy").waitFor();
    await page.screenshot({
      path: `${out}inicio-${name}.png`,
    });
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page
    .getByRole("navigation", { name: "Principal" })
    .getByRole("button", { name: "Cobrar", exact: true })
    .click();
  await page
    .getByRole("dialog", { name: "Cobrar" })
    .getByRole("link", { name: "Mostrador" })
    .waitFor();
  await page.screenshot({ path: `${out}inicio-390-cobrar.png` });
  console.log("capturas listas");
} finally {
  await browser.close();
  if (tenant) {
    const { createDb } = await import("../../../../../adapters/db/create-db.ts");
    const { branches } = await import(
      "../../../../../adapters/db/schema/merchants.ts"
    );
    const { eq } = await import("drizzle-orm");
    const { merchantUsers } = await import(
      "../../../../../adapters/db/schema/merchants.ts"
    );
    const { db, close } = createDb(process.env.DATABASE_URL, { max: 1 });
    try {
      await db
        .delete(merchantUsers)
        .where(eq(merchantUsers.merchantId, tenant.merchantId));
      await db.delete(branches).where(eq(branches.merchantId, tenant.merchantId));
    } finally {
      await close();
    }
    await deleteTenant(tenant);
  }
}
