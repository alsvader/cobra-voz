import { eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { createDb } from "../adapters/db/create-db";
import { branches, counterQrs } from "../adapters/db/schema";
import { assertLocalDatabase } from "../scripts/db/local-guard";
import { expect, signIn, test } from "./support/fixtures";

test("el build genera el cartel PDF con un QR ficticio", async ({
  page,
  tenant,
}) => {
  const url = process.env.DATABASE_URL!;
  assertLocalDatabase(url);
  const { db, close } = createDb(url);
  const merchantId = tenant.merchantId!;
  try {
    const [branch] = await db
      .select()
      .from(branches)
      .where(eq(branches.merchantId, merchantId));
    await db
      .insert(counterQrs)
      .values({
        merchantId,
        branchId: branch.id,
        status: "ready",
        peyQrId: `test-${randomUUID()}`,
        numRef: 42,
        qrPayload: "COBRAVOZ-QR-DE-PRUEBA",
        concept: "Prueba",
      });
    await signIn(page, tenant);
    const response = await page.request.get(
      `/api/counter-qr/poster?branchId=${branch.id}`,
    );
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("application/pdf");
    expect((await response.body()).subarray(0, 5).toString()).toBe("%PDF-");
  } finally {
    await db.delete(counterQrs).where(eq(counterQrs.merchantId, merchantId));
    await close();
  }
});
