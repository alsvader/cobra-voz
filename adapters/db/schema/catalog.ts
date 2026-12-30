import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  foreignKey,
  index,
  integer,
  pgTable,
  text,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { authUsers } from "drizzle-orm/supabase";
import { timestamps, timestamptz } from "./columns";
import { offerAvailability, productKind } from "./enums";
import { branches, merchants } from "./merchants";

/**
 * Categoría del negocio. El producto apunta aquí; el nombre no se copia.
 */
export const productCategories = pgTable(
  "product_categories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    merchantId: uuid("merchant_id")
      .notNull()
      .references(() => merchants.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
    ...timestamps,
  },
  (table) => [
    unique("product_categories_id_merchant_id_key").on(
      table.id,
      table.merchantId,
    ),
    index("product_categories_merchant_id_idx").on(table.merchantId),
    uniqueIndex("product_categories_merchant_name_key").on(
      table.merchantId,
      sql`lower(btrim(${table.name}))`,
    ),
    check(
      "product_categories_name_length",
      sql`char_length(btrim(${table.name})) between 1 and 40`,
    ),
  ],
).enableRLS();

/**
 * Artículo del negocio. El nombre, la foto y el precio base se comparten.
 * Lo que cambia por sucursal vive en `branch_offers`.
 */
export const products = pgTable(
  "products",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    merchantId: uuid("merchant_id")
      .notNull()
      .references(() => merchants.id, { onDelete: "restrict" }),
    categoryId: uuid("category_id").notNull(),
    name: text("name").notNull(),
    description: text("description"),
    basePriceCents: integer("base_price_cents").notNull(),
    /**
     * Lo que cuesta al negocio adquirirlo. `null` = no capturado, así que el
     * margen es desconocido (nunca se muestra un cero falso). El costo es del
     * producto: el mismo producto puede rendir margen distinto por sucursal
     * según el precio propio de cada una.
     */
    costCents: integer("cost_cents"),
    /** Clave en el bucket privado. La foto es una sola para todas las sucursales. */
    photoObjectKey: text("photo_object_key"),
    /** `bundle` es un paquete con nombre y precio propios, sin componentes. */
    kind: productKind("kind").notNull().default("item"),
    archivedAt: timestamptz("archived_at"),
    ...timestamps,
  },
  (table) => [
    unique("products_id_merchant_id_key").on(table.id, table.merchantId),
    index("products_merchant_id_idx").on(table.merchantId),
    index("products_category_id_idx").on(table.categoryId),
    uniqueIndex("products_merchant_name_active_key")
      .on(table.merchantId, sql`lower(btrim(${table.name}))`)
      .where(sql`${table.archivedAt} is null`),
    foreignKey({
      columns: [table.categoryId, table.merchantId],
      foreignColumns: [productCategories.id, productCategories.merchantId],
      name: "products_category_merchant_fkey",
    }).onDelete("restrict"),
    check(
      "products_name_length",
      sql`char_length(btrim(${table.name})) between 2 and 80`,
    ),
    check(
      "products_description_length",
      sql`${table.description} is null or char_length(${table.description}) between 1 and 280`,
    ),
    check(
      "products_base_price_positive",
      sql`${table.basePriceCents} > 0 and ${table.basePriceCents} <= 99999999`,
    ),
    check(
      "products_cost_non_negative",
      sql`${table.costCents} is null or (${table.costCents} >= 0 and ${table.costCents} <= 99999999)`,
    ),
    check(
      "products_photo_object_key",
      sql`${table.photoObjectKey} is null or ${table.photoObjectKey} ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}$'`,
    ),
  ],
).enableRLS();

/**
 * Oferta de un producto en una sucursal. Precio propio, agotado, conteo y
 * visibilidad pública no se copian al producto.
 */
export const branchOffers = pgTable(
  "branch_offers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    merchantId: uuid("merchant_id")
      .notNull()
      .references(() => merchants.id, { onDelete: "restrict" }),
    productId: uuid("product_id").notNull(),
    branchId: uuid("branch_id").notNull(),
    availability: offerAvailability("availability")
      .notNull()
      .default("available"),
    /** Vacío: la sucursal cobra el precio base del producto. */
    priceCentsOverride: integer("price_cents_override"),
    trackStock: boolean("track_stock").notNull().default(false),
    quantityOnHand: integer("quantity_on_hand"),
    quantityReserved: integer("quantity_reserved").notNull().default(0),
    /** El menú público filtra con esto. Caja no. */
    visiblePublicly: boolean("visible_publicly").notNull().default(false),
    ...timestamps,
  },
  (table) => [
    unique("branch_offers_product_branch_key").on(
      table.productId,
      table.branchId,
    ),
    unique("branch_offers_id_merchant_id_key").on(table.id, table.merchantId),
    index("branch_offers_branch_id_idx").on(table.branchId),
    foreignKey({
      columns: [table.productId, table.merchantId],
      foreignColumns: [products.id, products.merchantId],
      name: "branch_offers_product_merchant_fkey",
    }).onDelete("restrict"),
    foreignKey({
      columns: [table.branchId, table.merchantId],
      foreignColumns: [branches.id, branches.merchantId],
      name: "branch_offers_branch_merchant_fkey",
    }).onDelete("restrict"),
    check(
      "branch_offers_price_override_positive",
      sql`${table.priceCentsOverride} is null or (${table.priceCentsOverride} > 0 and ${table.priceCentsOverride} <= 99999999)`,
    ),
    check(
      "branch_offers_stock_shape",
      sql`(
        ${table.trackStock} = false
        and ${table.quantityOnHand} is null
        and ${table.quantityReserved} = 0
      ) or (
        ${table.trackStock} = true
        and ${table.quantityOnHand} is not null
        and ${table.quantityOnHand} >= 0
        and ${table.quantityReserved} >= 0
        and ${table.quantityReserved} <= ${table.quantityOnHand}
      )`,
    ),
  ],
).enableRLS();

/** Historial de conteo. El motivo queda visible; no se reescribe. */
export const stockAdjustments = pgTable(
  "stock_adjustments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    merchantId: uuid("merchant_id").notNull(),
    branchOfferId: uuid("branch_offer_id").notNull(),
    delta: integer("delta").notNull(),
    quantityAfter: integer("quantity_after").notNull(),
    reason: text("reason").notNull(),
    userId: uuid("user_id").references(() => authUsers.id, {
      onDelete: "set null",
    }),
    createdAt: timestamptz("created_at").notNull().defaultNow(),
  },
  (table) => [
    index("stock_adjustments_offer_idx").on(
      table.branchOfferId,
      table.createdAt,
    ),
    foreignKey({
      columns: [table.branchOfferId, table.merchantId],
      foreignColumns: [branchOffers.id, branchOffers.merchantId],
      name: "stock_adjustments_offer_merchant_fkey",
    }).onDelete("restrict"),
    check("stock_adjustments_delta_nonzero", sql`${table.delta} <> 0`),
    check(
      "stock_adjustments_quantity_after_nonnegative",
      sql`${table.quantityAfter} >= 0`,
    ),
    check(
      "stock_adjustments_reason_length",
      sql`char_length(btrim(${table.reason})) between 2 and 140`,
    ),
  ],
).enableRLS();

/** Solicitudes de alta completadas; la clave se limita a cada comercio. */
export const productCreationRequests = pgTable(
  "product_creation_requests",
  {
    merchantId: uuid("merchant_id")
      .notNull()
      .references(() => merchants.id, { onDelete: "restrict" }),
    idempotencyKey: uuid("idempotency_key").notNull(),
    payloadHash: text("payload_hash").notNull(),
    productId: uuid("product_id").notNull(),
    createdAt: timestamptz("created_at").notNull().defaultNow(),
  },
  (table) => [
    unique("product_creation_requests_merchant_key").on(
      table.merchantId,
      table.idempotencyKey,
    ),
    foreignKey({
      columns: [table.productId, table.merchantId],
      foreignColumns: [products.id, products.merchantId],
      name: "product_creation_requests_product_merchant_fkey",
    }).onDelete("restrict"),
    check(
      "product_creation_requests_hash_format",
      sql`${table.payloadHash} ~ '^[0-9a-f]{64}$'`,
    ),
  ],
).enableRLS();
