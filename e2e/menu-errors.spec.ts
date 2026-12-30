import { eq } from "drizzle-orm";
import { createDb } from "../adapters/db/create-db";
import { branches } from "../adapters/db/schema";
import { expect, signIn, test } from "./support/fixtures";
import { assertLocalDatabase } from "../scripts/db/local-guard";

test("un error no se queda en la URL", async ({ page, tenant }) => {
  const url = process.env.DATABASE_URL!;
  assertLocalDatabase(url);
  const { db, close } = createDb(url, { max: 1 });
  const merchantId = tenant.merchantId!;
  try {
    const [branch] = await db
      .select()
      .from(branches)
      .where(eq(branches.merchantId, merchantId));
    await db
      .update(branches)
      .set({
        menuPublishedAt: new Date(),
        menuTransferEnabled: true,
        menuTransferInstructions: null,
      })
      .where(eq(branches.id, branch.id));

    await signIn(page, tenant);
    await page.goto("/productos/menu");
    const branchSettings = page.getByRole("region", {
      name: "Configuración por sucursal",
    });
    // Transferencia activa sin instrucciones: el servidor debe rechazar.
    await branchSettings
      .getByRole("button", { name: "Guardar sucursal" })
      .click();
    await expect(branchSettings.getByRole("alert")).toContainText(
      "Escribe las instrucciones de transferencia para ofrecer ese pago.",
    );
    await expect(page).not.toHaveURL(/error=/);
    // Recargar no repite un aviso ya visto.
    await page.reload();
    await expect(branchSettings.getByRole("alert")).toHaveCount(0);
    await expect(page).not.toHaveURL(/error=/);
  } finally {
    await close();
  }
});
