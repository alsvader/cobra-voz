import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";
import type { Database } from "@/adapters/db/create-db";
import { branchOffers, products, stockAdjustments } from "@/adapters/db/schema";
import { branches } from "@/adapters/db/schema/merchants";
import { isValidAmountCents } from "@/modules/charges/amount";

const NAME_MIN = 2;
const NAME_MAX = 80;
const CATEGORY_MAX = 40;
const DESCRIPTION_MAX = 280;
const REASON_MIN = 2;
const REASON_MAX = 140;

export const PRODUCT_NAME_MESSAGE =
  "Escribe el nombre del producto, entre 2 y 80 caracteres.";
export const PRODUCT_NAME_TAKEN_MESSAGE =
  "Ya tienes un producto activo con ese nombre.";
export const PRODUCT_CATEGORY_MESSAGE =
  "Escribe la categoría, hasta 40 caracteres.";
export const PRODUCT_PRICE_MESSAGE = "Escribe un precio mayor que $0.00.";
export const STOCK_REASON_MESSAGE =
  "Escribe el motivo del ajuste, entre 2 y 140 caracteres.";

export type ProductKind = "item" | "bundle";
export type OfferAvailability = "available" | "sold_out";

export type CatalogError =
  | "invalid_name"
  | "invalid_category"
  | "invalid_description"
  | "invalid_price"
  | "name_taken"
  | "not_found"
  | "branch_not_found"
  | "offer_missing"
  | "offer_in_use"
  | "stock_not_tracked"
  | "stock_remaining"
  | "invalid_adjustment"
  | "insufficient_stock";

export type ProductInput = {
  name: string;
  category: string;
  description: string | null;
  basePriceCents: number;
  kind: ProductKind;
};

export type ProductSummary = {
  id: string;
  name: string;
  category: string;
  basePriceCents: number;
  kind: ProductKind;
  photoObjectKey: string | null;
  archivedAt: Date | null;
  offerCount: number;
};

export type OfferView = {
  id: string;
  branchId: string;
  branchName: string;
  availability: OfferAvailability;
  priceCentsOverride: number | null;
  effectivePriceCents: number;
  trackStock: boolean;
  quantityOnHand: number | null;
  quantityReserved: number;
  visiblePublicly: boolean;
  /** La foto vive en el producto: todas las ofertas leen la misma clave. */
  photoObjectKey: string | null;
};

export type ProductDetail = {
  id: string;
  name: string;
  category: string;
  description: string | null;
  basePriceCents: number;
  kind: ProductKind;
  photoObjectKey: string | null;
  archivedAt: Date | null;
  offers: OfferView[];
};

export type StockAdjustmentView = {
  id: string;
  delta: number;
  quantityAfter: number;
  reason: string;
  createdAt: Date;
};

type ParsedProduct =
  { ok: true; value: ProductInput } | { ok: false; error: CatalogError };

function clean(value: string): string {
  return value.trim();
}

export function parseProductInput(input: ProductInput): ParsedProduct {
  const name = clean(input.name);
  const category = clean(input.category);
  const description =
    input.description == null ? null : clean(input.description);
  if (name.length < NAME_MIN || name.length > NAME_MAX) {
    return { ok: false, error: "invalid_name" };
  }
  if (category.length < 1 || category.length > CATEGORY_MAX) {
    return { ok: false, error: "invalid_category" };
  }
  if (
    description != null &&
    (description.length < 1 || description.length > DESCRIPTION_MAX)
  ) {
    return { ok: false, error: "invalid_description" };
  }
  if (!isValidAmountCents(input.basePriceCents)) {
    return { ok: false, error: "invalid_price" };
  }
  return {
    ok: true,
    value: {
      name,
      category,
      description: description === "" ? null : description,
      basePriceCents: input.basePriceCents,
      kind: input.kind,
    },
  };
}

export function effectivePriceCents(
  basePriceCents: number,
  priceCentsOverride: number | null,
): number {
  return priceCentsOverride ?? basePriceCents;
}

/** Clave del bucket: una por producto, compartida por sus sucursales. */
export function productPhotoKey(merchantId: string, productId: string): string {
  return `${merchantId}/${productId}`;
}

function isUniqueViolation(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  if ("code" in error && error.code === "23505") return true;
  if ("cause" in error) return isUniqueViolation(error.cause);
  return false;
}

async function productInMerchant(
  db: Database,
  merchantId: string,
  productId: string,
) {
  const [row] = await db
    .select()
    .from(products)
    .where(and(eq(products.id, productId), eq(products.merchantId, merchantId)))
    .limit(1);
  return row ?? null;
}

export async function listProducts(
  db: Database,
  merchantId: string,
): Promise<ProductSummary[]> {
  const rows = await db
    .select({
      id: products.id,
      name: products.name,
      category: products.category,
      basePriceCents: products.basePriceCents,
      kind: products.kind,
      photoObjectKey: products.photoObjectKey,
      archivedAt: products.archivedAt,
      offerCount: sql<number>`count(${branchOffers.id})::int`,
    })
    .from(products)
    .leftJoin(branchOffers, eq(branchOffers.productId, products.id))
    .where(
      and(
        eq(products.merchantId, merchantId),
        sql`${products.archivedAt} is null`,
      ),
    )
    .groupBy(products.id)
    .orderBy(asc(products.name));
  return rows.map((row) => ({
    ...row,
    offerCount: Number(row.offerCount),
  }));
}

export async function getProduct(
  db: Database,
  merchantId: string,
  productId: string,
): Promise<ProductDetail | null> {
  const product = await productInMerchant(db, merchantId, productId);
  if (!product) return null;
  const offers = await listOffers(db, merchantId, productId, product);
  return {
    id: product.id,
    name: product.name,
    category: product.category,
    description: product.description,
    basePriceCents: product.basePriceCents,
    kind: product.kind,
    photoObjectKey: product.photoObjectKey,
    archivedAt: product.archivedAt,
    offers,
  };
}

async function listOffers(
  db: Database,
  merchantId: string,
  productId: string,
  product: { basePriceCents: number; photoObjectKey: string | null },
): Promise<OfferView[]> {
  const rows = await db
    .select({
      id: branchOffers.id,
      branchId: branchOffers.branchId,
      branchName: branches.name,
      availability: branchOffers.availability,
      priceCentsOverride: branchOffers.priceCentsOverride,
      trackStock: branchOffers.trackStock,
      quantityOnHand: branchOffers.quantityOnHand,
      quantityReserved: branchOffers.quantityReserved,
      visiblePublicly: branchOffers.visiblePublicly,
    })
    .from(branchOffers)
    .innerJoin(branches, eq(branches.id, branchOffers.branchId))
    .where(
      and(
        eq(branchOffers.merchantId, merchantId),
        eq(branchOffers.productId, productId),
      ),
    )
    .orderBy(asc(branches.name));
  return rows.map((row) => ({
    ...row,
    effectivePriceCents: effectivePriceCents(
      product.basePriceCents,
      row.priceCentsOverride,
    ),
    photoObjectKey: product.photoObjectKey,
  }));
}

export async function createProduct(
  db: Database,
  merchantId: string,
  input: ProductInput,
): Promise<
  { ok: true; productId: string } | { ok: false; error: CatalogError }
> {
  const parsed = parseProductInput(input);
  if (!parsed.ok) return parsed;
  try {
    const [created] = await db
      .insert(products)
      .values({ merchantId, ...parsed.value })
      .returning({ id: products.id });
    if (!created) return { ok: false, error: "not_found" };
    return { ok: true, productId: created.id };
  } catch (error) {
    if (isUniqueViolation(error)) return { ok: false, error: "name_taken" };
    throw error;
  }
}

export async function updateProduct(
  db: Database,
  merchantId: string,
  productId: string,
  input: ProductInput,
): Promise<{ ok: true } | { ok: false; error: CatalogError }> {
  const parsed = parseProductInput(input);
  if (!parsed.ok) return parsed;
  try {
    const [updated] = await db
      .update(products)
      .set({ ...parsed.value, updatedAt: new Date() })
      .where(
        and(eq(products.id, productId), eq(products.merchantId, merchantId)),
      )
      .returning({ id: products.id });
    if (!updated) return { ok: false, error: "not_found" };
    return { ok: true };
  } catch (error) {
    if (isUniqueViolation(error)) return { ok: false, error: "name_taken" };
    throw error;
  }
}

export async function setProductArchived(
  db: Database,
  merchantId: string,
  productId: string,
  archived: boolean,
): Promise<{ ok: true } | { ok: false; error: CatalogError }> {
  const [updated] = await db
    .update(products)
    .set({
      archivedAt: archived ? new Date() : null,
      updatedAt: new Date(),
    })
    .where(and(eq(products.id, productId), eq(products.merchantId, merchantId)))
    .returning({ id: products.id });
  if (!updated) return { ok: false, error: "not_found" };
  return { ok: true };
}

export async function setProductPhoto(
  db: Database,
  merchantId: string,
  productId: string,
  photoObjectKey: string | null,
): Promise<{ ok: true } | { ok: false; error: CatalogError }> {
  if (
    photoObjectKey != null &&
    photoObjectKey !== productPhotoKey(merchantId, productId)
  ) {
    return { ok: false, error: "not_found" };
  }
  const [updated] = await db
    .update(products)
    .set({ photoObjectKey, updatedAt: new Date() })
    .where(and(eq(products.id, productId), eq(products.merchantId, merchantId)))
    .returning({ id: products.id });
  if (!updated) return { ok: false, error: "not_found" };
  return { ok: true };
}

async function branchInMerchant(
  db: Database,
  merchantId: string,
  branchId: string,
) {
  const [row] = await db
    .select({ id: branches.id })
    .from(branches)
    .where(and(eq(branches.id, branchId), eq(branches.merchantId, merchantId)))
    .limit(1);
  return row ?? null;
}

export async function assignProductToBranch(
  db: Database,
  merchantId: string,
  productId: string,
  branchId: string,
): Promise<{ ok: true; offerId: string } | { ok: false; error: CatalogError }> {
  const product = await productInMerchant(db, merchantId, productId);
  if (!product) return { ok: false, error: "not_found" };
  const branch = await branchInMerchant(db, merchantId, branchId);
  if (!branch) return { ok: false, error: "branch_not_found" };

  const [existing] = await db
    .select({ id: branchOffers.id })
    .from(branchOffers)
    .where(
      and(
        eq(branchOffers.productId, productId),
        eq(branchOffers.branchId, branchId),
      ),
    )
    .limit(1);
  if (existing) return { ok: true, offerId: existing.id };

  const [created] = await db
    .insert(branchOffers)
    .values({ merchantId, productId, branchId })
    .returning({ id: branchOffers.id });
  if (!created) return { ok: false, error: "not_found" };
  return { ok: true, offerId: created.id };
}

export async function unassignProductFromBranch(
  db: Database,
  merchantId: string,
  productId: string,
  branchId: string,
): Promise<{ ok: true } | { ok: false; error: CatalogError }> {
  const [offer] = await db
    .select()
    .from(branchOffers)
    .where(
      and(
        eq(branchOffers.merchantId, merchantId),
        eq(branchOffers.productId, productId),
        eq(branchOffers.branchId, branchId),
      ),
    )
    .limit(1);
  if (!offer) return { ok: false, error: "offer_missing" };
  if (offer.quantityReserved > 0) return { ok: false, error: "offer_in_use" };

  const [adjustment] = await db
    .select({ id: stockAdjustments.id })
    .from(stockAdjustments)
    .where(eq(stockAdjustments.branchOfferId, offer.id))
    .limit(1);
  if (adjustment) return { ok: false, error: "offer_in_use" };

  await db
    .delete(branchOffers)
    .where(
      and(
        eq(branchOffers.id, offer.id),
        eq(branchOffers.merchantId, merchantId),
      ),
    );
  return { ok: true };
}

export type OfferPatch = {
  availability: OfferAvailability;
  priceCentsOverride: number | null;
  trackStock: boolean;
  visiblePublicly: boolean;
};

export async function updateBranchOffer(
  db: Database,
  merchantId: string,
  productId: string,
  branchId: string,
  patch: OfferPatch,
): Promise<{ ok: true } | { ok: false; error: CatalogError }> {
  if (
    patch.priceCentsOverride != null &&
    !isValidAmountCents(patch.priceCentsOverride)
  ) {
    return { ok: false, error: "invalid_price" };
  }
  if (patch.availability !== "available" && patch.availability !== "sold_out") {
    return { ok: false, error: "not_found" };
  }

  return db.transaction(async (tx) => {
    const [offer] = await tx
      .select()
      .from(branchOffers)
      .where(
        and(
          eq(branchOffers.merchantId, merchantId),
          eq(branchOffers.productId, productId),
          eq(branchOffers.branchId, branchId),
        ),
      )
      .limit(1);
    if (!offer) return { ok: false, error: "offer_missing" };

    let quantityOnHand = offer.quantityOnHand;
    if (patch.trackStock && !offer.trackStock) {
      quantityOnHand = 0;
    }
    if (!patch.trackStock && offer.trackStock) {
      if ((offer.quantityOnHand ?? 0) !== 0 || offer.quantityReserved !== 0) {
        return { ok: false, error: "stock_remaining" };
      }
      quantityOnHand = null;
    }

    await tx
      .update(branchOffers)
      .set({
        availability: patch.availability,
        priceCentsOverride: patch.priceCentsOverride,
        trackStock: patch.trackStock,
        quantityOnHand,
        visiblePublicly: patch.visiblePublicly,
        updatedAt: new Date(),
      })
      .where(eq(branchOffers.id, offer.id));
    return { ok: true };
  });
}

export async function adjustOfferStock(
  db: Database,
  input: {
    merchantId: string;
    productId: string;
    branchId: string;
    delta: number;
    reason: string;
    userId: string;
  },
): Promise<
  { ok: true; quantityAfter: number } | { ok: false; error: CatalogError }
> {
  const reason = clean(input.reason);
  if (reason.length < REASON_MIN || reason.length > REASON_MAX) {
    return { ok: false, error: "invalid_adjustment" };
  }
  if (!Number.isInteger(input.delta) || input.delta === 0) {
    return { ok: false, error: "invalid_adjustment" };
  }

  return db.transaction(async (tx) => {
    const [offer] = await tx
      .select()
      .from(branchOffers)
      .where(
        and(
          eq(branchOffers.merchantId, input.merchantId),
          eq(branchOffers.productId, input.productId),
          eq(branchOffers.branchId, input.branchId),
        ),
      )
      .limit(1);
    if (!offer) return { ok: false, error: "offer_missing" };
    if (!offer.trackStock || offer.quantityOnHand == null) {
      return { ok: false, error: "stock_not_tracked" };
    }

    const [updated] = await tx
      .update(branchOffers)
      .set({
        quantityOnHand: sql`${branchOffers.quantityOnHand} + ${input.delta}`,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(branchOffers.id, offer.id),
          sql`${branchOffers.quantityOnHand} + ${input.delta} >= ${branchOffers.quantityReserved}`,
          sql`${branchOffers.quantityOnHand} + ${input.delta} >= 0`,
        ),
      )
      .returning({ quantityOnHand: branchOffers.quantityOnHand });
    if (!updated || updated.quantityOnHand == null) {
      return { ok: false, error: "insufficient_stock" };
    }

    await tx.insert(stockAdjustments).values({
      merchantId: input.merchantId,
      branchOfferId: offer.id,
      delta: input.delta,
      quantityAfter: updated.quantityOnHand,
      reason,
      userId: input.userId,
    });
    return { ok: true, quantityAfter: updated.quantityOnHand };
  });
}

export async function listStockAdjustments(
  db: Database,
  merchantId: string,
  productId: string,
  branchId: string,
): Promise<StockAdjustmentView[] | null> {
  const [offer] = await db
    .select({ id: branchOffers.id })
    .from(branchOffers)
    .where(
      and(
        eq(branchOffers.merchantId, merchantId),
        eq(branchOffers.productId, productId),
        eq(branchOffers.branchId, branchId),
      ),
    )
    .limit(1);
  if (!offer) return null;
  return db
    .select({
      id: stockAdjustments.id,
      delta: stockAdjustments.delta,
      quantityAfter: stockAdjustments.quantityAfter,
      reason: stockAdjustments.reason,
      createdAt: stockAdjustments.createdAt,
    })
    .from(stockAdjustments)
    .where(
      and(
        eq(stockAdjustments.branchOfferId, offer.id),
        eq(stockAdjustments.merchantId, merchantId),
      ),
    )
    .orderBy(desc(stockAdjustments.createdAt));
}

export type BranchCatalogItem = {
  productId: string;
  name: string;
  category: string;
  kind: ProductKind;
  availability: OfferAvailability;
  effectivePriceCents: number;
  trackStock: boolean;
  /** Unidades que todavía se pueden vender. Null si no hay conteo. */
  availableUnits: number | null;
};

/** Ofertas de una sucursal, sin productos archivados. Incluye los agotados. */
export async function listBranchCatalog(
  db: Database,
  merchantId: string,
  branchId: string,
): Promise<BranchCatalogItem[]> {
  const rows = await db
    .select({
      productId: products.id,
      name: products.name,
      category: products.category,
      kind: products.kind,
      basePriceCents: products.basePriceCents,
      availability: branchOffers.availability,
      priceCentsOverride: branchOffers.priceCentsOverride,
      trackStock: branchOffers.trackStock,
      quantityOnHand: branchOffers.quantityOnHand,
      quantityReserved: branchOffers.quantityReserved,
    })
    .from(branchOffers)
    .innerJoin(products, eq(products.id, branchOffers.productId))
    .where(
      and(
        eq(branchOffers.merchantId, merchantId),
        eq(branchOffers.branchId, branchId),
        isNull(products.archivedAt),
      ),
    )
    .orderBy(asc(products.category), asc(products.name));

  return rows.map((row) => ({
    productId: row.productId,
    name: row.name,
    category: row.category,
    kind: row.kind,
    availability: row.availability,
    effectivePriceCents: effectivePriceCents(
      row.basePriceCents,
      row.priceCentsOverride,
    ),
    trackStock: row.trackStock,
    availableUnits: row.trackStock
      ? (row.quantityOnHand ?? 0) - row.quantityReserved
      : null,
  }));
}
