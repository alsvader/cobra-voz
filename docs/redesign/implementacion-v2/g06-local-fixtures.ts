/** Fixture sintético G06, exclusivamente para Supabase local; credenciales y tokens en /tmp. */
import { randomBytes, randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
import { eq } from "drizzle-orm";
import sharp from "sharp";
import { uploadProductPhoto } from "../../../adapters/storage/product-photos";
import { createDb } from "../../../adapters/db/create-db";
import {
  branches,
  charges,
  merchants,
  paymentLinks,
  payments,
  saleLines,
  saleOrders,
} from "../../../adapters/db/schema";
import { createTenant } from "../../../e2e/support/tenants";
import {
  findActiveBranchForUser,
  insertAdditionalBranch,
} from "../../../modules/branches/service";
import {
  assignProductToBranch,
  createProduct,
  updateBranchOffer,
  adjustOfferStock,
  productPhotoKey,
  setProductPhoto,
} from "../../../modules/catalog/service";
import { saveBranchPublication } from "../../../modules/menu/service";
import { assertLocalDatabase } from "../../../scripts/db/local-guard";

process.loadEnvFile(".env.local");
const url = process.env.DATABASE_URL;
if (!url || process.env.NEXT_PUBLIC_APP_ENV !== "local")
  throw new Error("Fixture solo local");
assertLocalDatabase(url);
async function main() {
  const tenant = await createTenant({ label: "G06 Café Central" });
  if (!tenant.merchantId) throw new Error("Falta comercio");
  const merchantId = tenant.merchantId;
  const { db, close } = createDb(url!, { max: 1 });
  try {
    const [merchant] = await db
      .update(merchants)
      .set({ name: "Café Central" })
      .where(eq(merchants.id, merchantId))
      .returning({ code: merchants.publicCode });
    const principal = await findActiveBranchForUser(
      db,
      tenant.userId,
      merchantId,
    );
    await db
      .update(branches)
      .set({ name: "Centro" })
      .where(eq(branches.id, principal.id));
    const other = await insertAdditionalBranch(db, {
      userId: tenant.userId,
      merchantId,
      name: "Norte",
    });
    if (!other.ok) throw new Error(other.error);
    for (const branchId of [principal.id, other.branchId]) {
      const result = await saveBranchPublication(db, merchantId, branchId, {
        address:
          branchId === principal.id
            ? "Av. Juárez 123, Centro"
            : "Calle Norte 100",
        whatsappPhone: "",
        published: true,
        ordersPaused: false,
      });
      if (!result.ok) throw new Error(result.error);
    }
    const items = [
      {
        name: "Capuchino",
        category: "Bebidas",
        description: "Espresso con leche espumada",
        basePriceCents: 5500,
      },
      {
        name: "Croissant",
        category: "Alimentos",
        description: "Croissant de mantequilla",
        basePriceCents: 4500,
      },
      {
        name: "Americano",
        category: "Bebidas",
        description: null,
        basePriceCents: 3500,
      },
      {
        name: "Pastel de chocolate",
        category: "Postres",
        description: null,
        basePriceCents: 6500,
      },
    ];
    const ids: string[] = [];
    for (const item of items) {
      const result = await createProduct(db, merchantId, {
        ...item,
        kind: "item",
      });
      if (!result.ok) throw new Error(result.error);
      ids.push(result.productId);
      const offsets = [390, 584, 774, 950];
      const photo = await sharp(
        "docs/redesign/hadoff-v2/06_Grupos/G06_MENU_PUBLICO/MENU_PUBLICO_MOBILE.png",
      )
        .extract({
          left: 56,
          top: offsets[ids.length - 1],
          width: 138,
          height: 138,
        })
        .png()
        .toBuffer();
      const objectKey = productPhotoKey(merchantId, result.productId);
      const uploaded = await uploadProductPhoto({
        objectKey,
        bytes: photo,
        contentType: "image/png",
      });
      if (!uploaded.ok) throw new Error(uploaded.error);
      await setProductPhoto(db, merchantId, result.productId, objectKey);
      for (const branchId of [principal.id, other.branchId]) {
        const assigned = await assignProductToBranch(
          db,
          merchantId,
          result.productId,
          branchId,
        );
        if (!assigned.ok) throw new Error(assigned.error);
        const updated = await updateBranchOffer(
          db,
          merchantId,
          result.productId,
          branchId,
          {
            availability: "available",
            priceCentsOverride:
              branchId === other.branchId ? item.basePriceCents + 500 : null,
            trackStock: true,
            visiblePublicly: true,
          },
        );
        if (!updated.ok) throw new Error(updated.error);
        const stock = await adjustOfferStock(db, {
          merchantId,
          productId: result.productId,
          branchId,
          delta: 20,
          reason: "Fixture G06",
          userId: tenant.userId,
        });
        if (!stock.ok) throw new Error(stock.error);
      }
    }
    const tokens: string[] = [];
    for (const paid of [false, true]) {
      const key = randomUUID();
      const [charge] = await db
        .insert(charges)
        .values({
          merchantId,
          branchId: principal.id,
          amountCents: 15500,
          status: "waiting_payment",
          idempotencyKey: key,
          collectionMethod: "link",
        })
        .returning();
      const [link] = await db
        .insert(paymentLinks)
        .values({
          chargeId: charge.id,
          peyPaymentLinkId: key,
          url: "https://example.com/pago-sintetico",
          expiresAt: new Date(Date.now() + 86400000),
        })
        .returning();
      if (paid) {
        const now = new Date();
        const [payment] = await db
          .insert(payments)
          .values({
            paymentLinkId: link.id,
            providerTransactionId: key,
            amountCents: 15500,
            reconciliationStatus: "reconciled",
            evidenceSource: "provider_query",
            paidAt: now,
            reconciledAt: now,
          })
          .returning();
        await db
          .update(charges)
          .set({ status: "paid", paidPaymentId: payment.id })
          .where(eq(charges.id, charge.id));
      }
      const token = randomBytes(16).toString("hex");
      tokens.push(token);
      const now = new Date();
      const [order] = await db
        .insert(saleOrders)
        .values({
          merchantId,
          branchId: principal.id,
          chargeId: charge.id,
          origin: "menu",
          totalCents: 15500,
          idempotencyKey: key,
          customerWhatsapp: "5555555555",
          publicAccessToken: token,
          fulfillmentStatus: paid ? "preparing" : "pending",
          confirmedAt: paid ? now : null,
          preparingAt: paid ? now : null,
        })
        .returning();
      await db.insert(saleLines).values([
        {
          saleOrderId: order.id,
          productId: ids[0],
          nameSnapshot: items[0].name,
          quantity: 2,
          unitPriceCents: 5500,
          lineTotalCents: 11000,
          trackStock: true,
          position: 0,
        },
        {
          saleOrderId: order.id,
          productId: ids[1],
          nameSnapshot: items[1].name,
          quantity: 1,
          unitPriceCents: 4500,
          lineTotalCents: 4500,
          trackStock: true,
          position: 1,
        },
      ]);
    }
    writeFileSync(
      "/tmp/g06-fixture.json",
      JSON.stringify(
        {
          email: tenant.email,
          password: tenant.password,
          merchantId,
          publicCode: merchant.code,
          branchId: principal.id,
          tokens,
        },
        null,
        2,
      ),
      { mode: 0o600 },
    );
    console.log("Fixture G06 creado; acceso en /tmp/g06-fixture.json");
  } finally {
    await close();
  }
}
void main();
