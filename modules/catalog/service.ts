import { createHash } from "node:crypto";
import { and, asc, desc, eq, inArray, isNull, or, sql } from "drizzle-orm";
import type { Database } from "@/adapters/db/create-db";
import {
  branchOffers,
  productCategories,
  productCreationRequests,
  products,
  saleLines,
  saleOrders,
  stockAdjustments,
} from "@/adapters/db/schema";
import { branches } from "@/adapters/db/schema/merchants";
import { isValidAmountCents, isValidCostCents } from "@/modules/charges/amount";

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
export const CATEGORY_TAKEN_MESSAGE = "Ya tienes una categoría con ese nombre.";
export const PRODUCT_PRICE_MESSAGE =
  "Escribe un precio de venta mayor que $0.00.";
export const STOCK_REASON_MESSAGE =
  "Escribe el motivo del ajuste, entre 2 y 140 caracteres.";

export type ProductKind = "item" | "bundle";
export type OfferAvailability = "available" | "sold_out";

export type CategoryError = "invalid_category" | "category_taken" | "not_found";

export type CategorySummary = {
  id: string;
  name: string;
  productCount: number;
};

export type CatalogError =
  | "invalid_name"
  | "invalid_kind"
  | "invalid_category"
  | "invalid_description"
  | "invalid_price"
  | "invalid_cost"
  | "name_taken"
  | "not_found"
  | "branch_not_found"
  | "offer_missing"
  | "offer_in_use"
  | "stock_not_tracked"
  | "stock_remaining"
  | "stock_in_orders"
  | "invalid_adjustment"
  | "insufficient_stock"
  | "invalid_branches"
  | "invalid_initial_stock"
  | "invalid_idempotency_key"
  | "idempotency_conflict";

export type ProductInput = {
  name: string;
  category: string;
  description: string | null;
  basePriceCents: number;
  kind: ProductKind;
  /** Costo de adquisición. `null` o ausente = margen desconocido. */
  costCents?: number | null;
};

export type ProductSummary = {
  id: string;
  name: string;
  category: string;
  basePriceCents: number;
  /** Costo de adquisición. `null` = margen desconocido. */
  costCents: number | null;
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
  /** Costo heredado del producto; se repite aquí para calcular el margen. */
  costCents: number | null;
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
  costCents: number | null;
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

function parseCategoryName(
  raw: string,
): { ok: true; name: string } | { ok: false; error: "invalid_category" } {
  const name = clean(raw);
  if (name.length < 1 || name.length > CATEGORY_MAX) {
    return { ok: false, error: "invalid_category" };
  }
  return { ok: true, name };
}

export function parseProductInput(input: ProductInput): ParsedProduct {
  const name = clean(input.name);
  const category = parseCategoryName(input.category);
  const description =
    input.description == null ? null : clean(input.description);
  if (name.length < NAME_MIN || name.length > NAME_MAX) {
    return { ok: false, error: "invalid_name" };
  }
  if (!category.ok) return category;
  if (
    description != null &&
    (description.length < 1 || description.length > DESCRIPTION_MAX)
  ) {
    return { ok: false, error: "invalid_description" };
  }
  if (!isValidAmountCents(input.basePriceCents)) {
    return { ok: false, error: "invalid_price" };
  }
  // El costo admite `0`; un valor presente que no sea un costo válido se
  // rechaza aquí aunque el cliente o la acción lo hayan dejado pasar.
  if (
    input.costCents !== undefined &&
    input.costCents !== null &&
    !isValidCostCents(input.costCents)
  ) {
    return { ok: false, error: "invalid_cost" };
  }
  return {
    ok: true,
    value: {
      name,
      category: category.name,
      description: description === "" ? null : description,
      basePriceCents: input.basePriceCents,
      kind: input.kind,
      costCents: input.costCents ?? null,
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
      category: productCategories.name,
      basePriceCents: products.basePriceCents,
      costCents: products.costCents,
      kind: products.kind,
      photoObjectKey: products.photoObjectKey,
      archivedAt: products.archivedAt,
      offerCount: sql<number>`count(${branchOffers.id})::int`,
    })
    .from(products)
    .innerJoin(productCategories, eq(productCategories.id, products.categoryId))
    .leftJoin(branchOffers, eq(branchOffers.productId, products.id))
    .where(
      and(
        eq(products.merchantId, merchantId),
        sql`${products.archivedAt} is null`,
      ),
    )
    .groupBy(products.id, productCategories.name)
    .orderBy(asc(products.name));
  return rows.map((row) => ({
    ...row,
    offerCount: Number(row.offerCount),
  }));
}

/** Catálogo completo con la oferta de la sucursal activa, incluidas filas sin asignar. */
export async function listProductsForBranch(
  db: Database,
  merchantId: string,
  branchId: string,
  filters: { query?: string; category?: string; stock?: string } = {},
): Promise<{ products: ProductSummary[]; offers: BranchCatalogItem[] }> {
  const stockCondition =
    filters.stock === "sin_asignar"
      ? isNull(branchOffers.id)
      : filters.stock === "manual"
        ? eq(branchOffers.availability, "sold_out")
        : filters.stock === "sin_conteo"
          ? and(
              eq(branchOffers.availability, "available"),
              eq(branchOffers.trackStock, false),
            )
          : filters.stock === "agotado"
            ? and(
                eq(branchOffers.availability, "available"),
                eq(branchOffers.trackStock, true),
                sql`${branchOffers.quantityOnHand} = ${branchOffers.quantityReserved}`,
              )
            : filters.stock === "disponible"
              ? and(
                  eq(branchOffers.availability, "available"),
                  eq(branchOffers.trackStock, true),
                  sql`${branchOffers.quantityOnHand} > ${branchOffers.quantityReserved}`,
                )
              : undefined;
  const query = filters.query?.trim();
  const rows = await db
    .select({
      id: products.id,
      name: products.name,
      category: productCategories.name,
      basePriceCents: products.basePriceCents,
      costCents: products.costCents,
      kind: products.kind,
      photoObjectKey: products.photoObjectKey,
      archivedAt: products.archivedAt,
      offerCount: sql<number>`(select count(*)::int from branch_offers all_offers where all_offers.product_id = ${products.id} and all_offers.merchant_id = ${merchantId})`,
      offerId: branchOffers.id,
      availability: branchOffers.availability,
      priceCentsOverride: branchOffers.priceCentsOverride,
      trackStock: branchOffers.trackStock,
      quantityOnHand: branchOffers.quantityOnHand,
      quantityReserved: branchOffers.quantityReserved,
    })
    .from(products)
    .innerJoin(productCategories, eq(productCategories.id, products.categoryId))
    .leftJoin(
      branchOffers,
      and(
        eq(branchOffers.productId, products.id),
        eq(branchOffers.merchantId, merchantId),
        eq(branchOffers.branchId, branchId),
      ),
    )
    .where(
      and(
        eq(products.merchantId, merchantId),
        isNull(products.archivedAt),
        filters.category
          ? eq(productCategories.name, filters.category)
          : undefined,
        query
          ? or(
              sql`position(lower(${query}) in lower(${products.name})) > 0`,
              sql`position(lower(${query}) in lower(${productCategories.name})) > 0`,
            )
          : undefined,
        stockCondition,
      ),
    )
    .orderBy(asc(products.name));
  return {
    products: rows.map((row) => ({
      id: row.id,
      name: row.name,
      category: row.category,
      basePriceCents: row.basePriceCents,
      costCents: row.costCents,
      kind: row.kind,
      photoObjectKey: row.photoObjectKey,
      archivedAt: row.archivedAt,
      offerCount: Number(row.offerCount),
    })),
    offers: rows.flatMap((row) =>
      row.offerId &&
      row.availability !== null &&
      row.trackStock !== null &&
      row.quantityReserved !== null
        ? [
            {
              productId: row.id,
              name: row.name,
              category: row.category,
              kind: row.kind,
              availability: row.availability,
              effectivePriceCents: effectivePriceCents(
                row.basePriceCents,
                row.priceCentsOverride,
              ),
              trackStock: row.trackStock,
              quantityOnHand: row.quantityOnHand,
              quantityReserved: row.quantityReserved,
              availableUnits:
                row.trackStock && row.quantityOnHand !== null
                  ? row.quantityOnHand - row.quantityReserved
                  : null,
            },
          ]
        : [],
    ),
  };
}

export async function getProduct(
  db: Database,
  merchantId: string,
  productId: string,
): Promise<ProductDetail | null> {
  const product = await productInMerchant(db, merchantId, productId);
  if (!product) return null;
  const [category] = await db
    .select({ name: productCategories.name })
    .from(productCategories)
    .where(eq(productCategories.id, product.categoryId))
    .limit(1);
  if (!category) return null;
  const offers = await listOffers(db, merchantId, productId, product);
  return {
    id: product.id,
    name: product.name,
    category: category.name,
    description: product.description,
    basePriceCents: product.basePriceCents,
    costCents: product.costCents,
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
  product: { basePriceCents: number; photoObjectKey: string | null; costCents: number | null },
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
    costCents: product.costCents,
    photoObjectKey: product.photoObjectKey,
  }));
}

type CategoryWriter = Pick<Database, "select" | "insert">;

/** Reutiliza la categoría del negocio o la crea. El nombre ya viene recortado. */
async function resolveCategory(
  db: CategoryWriter,
  merchantId: string,
  name: string,
): Promise<
  { ok: true; categoryId: string } | { ok: false; error: "invalid_category" }
> {
  const [existing] = await db
    .select({ id: productCategories.id })
    .from(productCategories)
    .where(
      and(
        eq(productCategories.merchantId, merchantId),
        sql`lower(btrim(${productCategories.name})) = lower(${name})`,
      ),
    )
    .limit(1);
  if (existing) return { ok: true, categoryId: existing.id };

  const [created] = await db
    .insert(productCategories)
    .values({ merchantId, name })
    .onConflictDoNothing()
    .returning({ id: productCategories.id });
  if (created) return { ok: true, categoryId: created.id };
  const [raced] = await db
    .select({ id: productCategories.id })
    .from(productCategories)
    .where(
      and(
        eq(productCategories.merchantId, merchantId),
        sql`lower(btrim(${productCategories.name})) = lower(${name})`,
      ),
    )
    .limit(1);
  if (!raced) throw new Error("No se pudo resolver la categoría");
  return { ok: true, categoryId: raced.id };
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
    return await db.transaction(async (tx) => {
      const category = await resolveCategory(
        tx,
        merchantId,
        parsed.value.category,
      );
      if (!category.ok) return category;
      const [created] = await tx
        .insert(products)
        .values({
          merchantId,
          categoryId: category.categoryId,
          name: parsed.value.name,
          description: parsed.value.description,
          basePriceCents: parsed.value.basePriceCents,
          costCents: parsed.value.costCents,
          kind: parsed.value.kind,
        })
        .returning({ id: products.id });
      if (!created) return { ok: false, error: "not_found" as const };
      return { ok: true as const, productId: created.id };
    });
  } catch (error) {
    if (isUniqueViolation(error)) return { ok: false, error: "name_taken" };
    throw error;
  }
}

export type InitialBranchOffer = {
  branchId: string;
  trackStock: boolean;
  quantityOnHand: number | null;
  visiblePublicly: boolean;
  /**
   * Precio propio en centavos o `null` para heredar el precio base.
   * Opcional: las llamadas anteriores al alta por sucursal no lo enviaban y
   * se interpretan como herencia.
   */
  priceCentsOverride?: number | null;
};

type NormalizedBranchOffer = {
  branchId: string;
  trackStock: boolean;
  quantityOnHand: number | null;
  visiblePublicly: boolean;
  priceCentsOverride: number | null;
};

/**
 * Identidad del payload idempotente.
 *
 * Las solicitudes registradas antes de admitir precio por sucursal se
 * hashearon sin `priceCentsOverride`, y las anteriores al costo se hashearon
 * sin `costCents`. Para que un reintento siga devolviendo el mismo producto,
 * cada clave solo aparece cuando tiene valor: un alta sin override y sin costo
 * produce exactamente el mismo JSON (y el mismo hash) que antes. Un precio
 * propio o un costo explícito cambian el hash y por tanto se detectan como
 * conflicto.
 */
export function creationRequestHash(
  product: ProductInput,
  assignments: NormalizedBranchOffer[],
): string {
  const normalized = assignments.map((assignment) =>
    assignment.priceCentsOverride == null
      ? {
          branchId: assignment.branchId,
          trackStock: assignment.trackStock,
          quantityOnHand: assignment.quantityOnHand,
          visiblePublicly: assignment.visiblePublicly,
        }
      : { ...assignment },
  );
  const { costCents, ...productWithoutCost } = product;
  return createHash("sha256")
    .update(
      JSON.stringify({
        product:
          costCents == null ? productWithoutCost : { ...product, costCents },
        assignments: normalized,
      }),
    )
    .digest("hex");
}

/** Alta nueva: la clave pertenece al comercio y la transacción incluye historial. */
export async function createProductWithBranches(
  db: Database,
  merchantId: string,
  userId: string,
  idempotencyKey: string,
  input: ProductInput,
  assignments: InitialBranchOffer[],
): Promise<
  { ok: true; productId: string } | { ok: false; error: CatalogError }
> {
  const parsed = parseProductInput(input);
  if (!parsed.ok) return parsed;
  if (input.kind !== "item" && input.kind !== "bundle")
    return { ok: false, error: "invalid_kind" };
  const uuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuid.test(idempotencyKey))
    return { ok: false, error: "invalid_idempotency_key" };
  if (
    !Array.isArray(assignments) ||
    !assignments.length ||
    assignments.some((a) => !a || !uuid.test(a.branchId)) ||
    new Set(assignments.map((a) => a.branchId.toLowerCase())).size !==
      assignments.length
  )
    return { ok: false, error: "invalid_branches" };
  if (
    assignments.some(
      (a) =>
        typeof a.trackStock !== "boolean" ||
        typeof a.visiblePublicly !== "boolean" ||
        (a.trackStock
          ? !Number.isInteger(a.quantityOnHand) ||
            a.quantityOnHand! < 0 ||
            a.quantityOnHand! > 2147483647
          : a.quantityOnHand !== null),
    )
  )
    return { ok: false, error: "invalid_initial_stock" };
  // El override se valida aquí, no solo en la acción: `undefined` es herencia
  // (llamadas anteriores al contrato) y un valor presente debe ser un importe
  // entero positivo dentro del límite, igual que en el detalle.
  if (
    assignments.some(
      (a) =>
        a.priceCentsOverride !== undefined &&
        a.priceCentsOverride !== null &&
        !isValidAmountCents(a.priceCentsOverride),
    )
  )
    return { ok: false, error: "invalid_price" };
  const ordered: NormalizedBranchOffer[] = assignments
    .map((a) => ({
      branchId: a.branchId.toLowerCase(),
      trackStock: a.trackStock,
      quantityOnHand: a.quantityOnHand,
      visiblePublicly: a.visiblePublicly,
      priceCentsOverride: a.priceCentsOverride ?? null,
    }))
    .sort((a, b) => a.branchId.localeCompare(b.branchId));
  const hash = creationRequestHash(parsed.value, ordered);
  try {
    return await db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${merchantId + ":" + idempotencyKey.toLowerCase()}, 0))`,
      );
      const [prior] = await tx
        .select()
        .from(productCreationRequests)
        .where(
          and(
            eq(productCreationRequests.merchantId, merchantId),
            eq(productCreationRequests.idempotencyKey, idempotencyKey),
          ),
        )
        .limit(1);
      if (prior)
        return prior.payloadHash === hash
          ? { ok: true as const, productId: prior.productId }
          : { ok: false as const, error: "idempotency_conflict" as const };
      const enabled = await tx
        .select({ id: branches.id })
        .from(branches)
        .where(
          and(
            eq(branches.merchantId, merchantId),
            inArray(
              branches.id,
              ordered.map((a) => a.branchId),
            ),
            isNull(branches.disabledAt),
          ),
        )
        .orderBy(asc(branches.id))
        .for("update");
      if (enabled.length !== ordered.length)
        return { ok: false as const, error: "branch_not_found" as const };
      const category = await resolveCategory(
        tx,
        merchantId,
        parsed.value.category,
      );
      if (!category.ok) return category;
      const [product] = await tx
        .insert(products)
        .values({
          merchantId,
          categoryId: category.categoryId,
          name: parsed.value.name,
          description: parsed.value.description,
          basePriceCents: parsed.value.basePriceCents,
          costCents: parsed.value.costCents,
          kind: parsed.value.kind,
        })
        .returning({ id: products.id });
      if (!product) throw new Error("No se pudo crear el producto");
      for (const assignment of ordered) {
        const [offer] = await tx
          .insert(branchOffers)
          .values({
            merchantId,
            productId: product.id,
            branchId: assignment.branchId,
            trackStock: assignment.trackStock,
            quantityOnHand: assignment.quantityOnHand,
            visiblePublicly: assignment.visiblePublicly,
            priceCentsOverride: assignment.priceCentsOverride,
          })
          .returning({ id: branchOffers.id });
        if (!offer) throw new Error("No se pudo crear la oferta");
        if (assignment.trackStock && assignment.quantityOnHand! > 0)
          await tx.insert(stockAdjustments).values({
            merchantId,
            branchOfferId: offer.id,
            delta: assignment.quantityOnHand!,
            quantityAfter: assignment.quantityOnHand!,
            reason: "Existencia inicial",
            userId,
          });
      }
      await tx.insert(productCreationRequests).values({
        merchantId,
        idempotencyKey,
        payloadHash: hash,
        productId: product.id,
      });
      return { ok: true as const, productId: product.id };
    });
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
    return await db.transaction(async (tx) => {
      const category = await resolveCategory(
        tx,
        merchantId,
        parsed.value.category,
      );
      if (!category.ok) return category;
      const [updated] = await tx
        .update(products)
        .set({
          name: parsed.value.name,
          categoryId: category.categoryId,
          description: parsed.value.description,
          basePriceCents: parsed.value.basePriceCents,
          costCents: parsed.value.costCents,
          kind: parsed.value.kind,
          updatedAt: new Date(),
        })
        .where(
          and(eq(products.id, productId), eq(products.merchantId, merchantId)),
        )
        .returning({ id: products.id });
      if (!updated) return { ok: false, error: "not_found" as const };
      return { ok: true as const };
    });
  } catch (error) {
    if (isUniqueViolation(error)) return { ok: false, error: "name_taken" };
    throw error;
  }
}

export async function listCategories(
  db: Database,
  merchantId: string,
): Promise<CategorySummary[]> {
  const rows = await db
    .select({
      id: productCategories.id,
      name: productCategories.name,
      productCount: sql<number>`count(${products.id}) filter (where ${products.archivedAt} is null)::int`,
    })
    .from(productCategories)
    .leftJoin(products, eq(products.categoryId, productCategories.id))
    .where(eq(productCategories.merchantId, merchantId))
    .groupBy(productCategories.id, productCategories.name)
    .orderBy(asc(productCategories.name));
  return rows.map((row) => ({
    ...row,
    productCount: Number(row.productCount),
  }));
}

export async function createCategory(
  db: Database,
  merchantId: string,
  name: string,
): Promise<
  { ok: true; categoryId: string } | { ok: false; error: CategoryError }
> {
  const parsed = parseCategoryName(name);
  if (!parsed.ok) return parsed;
  const [existing] = await db
    .select({ id: productCategories.id })
    .from(productCategories)
    .where(
      and(
        eq(productCategories.merchantId, merchantId),
        sql`lower(btrim(${productCategories.name})) = lower(${parsed.name})`,
      ),
    )
    .limit(1);
  if (existing) return { ok: false, error: "category_taken" };
  try {
    const [created] = await db
      .insert(productCategories)
      .values({ merchantId, name: parsed.name })
      .returning({ id: productCategories.id });
    if (!created) return { ok: false, error: "not_found" };
    return { ok: true, categoryId: created.id };
  } catch (error) {
    if (isUniqueViolation(error)) return { ok: false, error: "category_taken" };
    throw error;
  }
}

export async function renameCategory(
  db: Database,
  merchantId: string,
  categoryId: string,
  name: string,
): Promise<{ ok: true } | { ok: false; error: CategoryError }> {
  const parsed = parseCategoryName(name);
  if (!parsed.ok) return parsed;
  const [clash] = await db
    .select({ id: productCategories.id })
    .from(productCategories)
    .where(
      and(
        eq(productCategories.merchantId, merchantId),
        sql`lower(btrim(${productCategories.name})) = lower(${parsed.name})`,
        sql`${productCategories.id} <> ${categoryId}`,
      ),
    )
    .limit(1);
  if (clash) return { ok: false, error: "category_taken" };
  try {
    const [updated] = await db
      .update(productCategories)
      .set({ name: parsed.name, updatedAt: new Date() })
      .where(
        and(
          eq(productCategories.id, categoryId),
          eq(productCategories.merchantId, merchantId),
        ),
      )
      .returning({ id: productCategories.id });
    if (!updated) return { ok: false, error: "not_found" };
    return { ok: true };
  } catch (error) {
    if (isUniqueViolation(error)) return { ok: false, error: "category_taken" };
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
      .for("update")
      .limit(1);
    if (!offer) return { ok: false, error: "offer_missing" };
    if (offer.quantityReserved > 0) return { ok: false, error: "offer_in_use" };

    const [adjustment] = await tx
      .select({ id: stockAdjustments.id })
      .from(stockAdjustments)
      .where(eq(stockAdjustments.branchOfferId, offer.id))
      .limit(1);
    if (adjustment) return { ok: false, error: "offer_in_use" };

    const [activeOrder] = await tx
      .select({ id: saleOrders.id })
      .from(saleOrders)
      .innerJoin(saleLines, eq(saleLines.saleOrderId, saleOrders.id))
      .where(
        and(
          eq(saleOrders.merchantId, merchantId),
          eq(saleOrders.branchId, branchId),
          eq(saleOrders.origin, "menu"),
          isNull(saleOrders.cancelledAt),
          inArray(saleOrders.fulfillmentStatus, [
            "confirmed",
            "preparing",
            "ready",
          ]),
          eq(saleLines.productId, productId),
          eq(saleLines.trackStock, true),
        ),
      )
      .limit(1);
    if (activeOrder) return { ok: false, error: "offer_in_use" };

    await tx
      .delete(branchOffers)
      .where(
        and(
          eq(branchOffers.id, offer.id),
          eq(branchOffers.merchantId, merchantId),
        ),
      );
    return { ok: true };
  });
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
      .for("update")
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
      const [activeOrder] = await tx
        .select({ id: saleOrders.id })
        .from(saleOrders)
        .innerJoin(saleLines, eq(saleLines.saleOrderId, saleOrders.id))
        .where(
          and(
            eq(saleOrders.merchantId, merchantId),
            eq(saleOrders.branchId, branchId),
            eq(saleOrders.origin, "menu"),
            isNull(saleOrders.cancelledAt),
            inArray(saleOrders.fulfillmentStatus, [
              "confirmed",
              "preparing",
              "ready",
            ]),
            eq(saleLines.productId, productId),
            eq(saleLines.trackStock, true),
          ),
        )
        .limit(1);
      if (activeOrder) return { ok: false, error: "stock_in_orders" };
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
  /** Existencias de la oferta. Null si no hay conteo. No resta las apartadas. */
  quantityOnHand: number | null;
  quantityReserved: number;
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
      category: productCategories.name,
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
    .innerJoin(productCategories, eq(productCategories.id, products.categoryId))
    .where(
      and(
        eq(branchOffers.merchantId, merchantId),
        eq(branchOffers.branchId, branchId),
        isNull(products.archivedAt),
      ),
    )
    .orderBy(asc(productCategories.name), asc(products.name));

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
    quantityOnHand: row.trackStock ? row.quantityOnHand : null,
    quantityReserved: row.quantityReserved,
  }));
}
