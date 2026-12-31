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
import { publicCatalogKind } from "./enums";

/**
 * Comercio del piloto. Solo guarda datos públicos no sensibles: las
 * credenciales de Pey viven en variables de entorno del servidor (RN-20).
 */
export const merchants = pgTable(
  "merchants",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    /** Zona IANA usada en CONSULTAS de reportes (día comercial); el UTC no se toca. */
    timezone: text("timezone").notNull().default("America/Mexico_City"),
    /** Identificador de la cuenta receptora ya registrada en Pey (`bankAccountId`). */
    peyBankAccountId: text("pey_bank_account_id").notNull(),
    /** Etiqueta no sensible para A02, p. ej. «Cuenta terminación 1234». */
    receivingAccountLabel: text("receiving_account_label"),
    /** Vacío mientras el comercio se puede usar. Los cobros históricos se quedan. */
    disabledAt: timestamptz("disabled_at"),
    /** Enlace público estable. 32 hex, distinto del id interno. */
    publicCode: text("public_code")
      .notNull()
      .default(sql`replace(gen_random_uuid()::text, '-', '')`),
    /** Dirección pública legible, asignada de forma estable por la base. */
    publicSlug: text("public_slug").notNull().default(""),
    /** WhatsApp del negocio. Respaldo si la sucursal no tiene el suyo. */
    whatsappPhone: text("whatsapp_phone"),
    menuLogoKey: text("menu_logo_key"),
    menuBannerKey: text("menu_banner_key"),
    menuFestiveEnabled: boolean("menu_festive_enabled")
      .notNull()
      .default(false),
    ...timestamps,
  },
  (table) => [
    unique("merchants_public_code_key").on(table.publicCode),
    unique("merchants_public_slug_key").on(table.publicSlug),
    check(
      "merchants_public_slug_format",
      sql`${table.publicSlug} ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(${table.publicSlug}) <= 80 and ${table.publicSlug} !~ '^[0-9a-f]{32}$' and ${table.publicSlug} <> 'og-unavailable'`,
    ),
    check(
      "merchants_public_code_token",
      sql`${table.publicCode} ~ '^[0-9a-f]{32}$'`,
    ),
    check(
      "merchants_whatsapp_phone",
      sql`${table.whatsappPhone} is null or ${table.whatsappPhone} ~ '^[0-9]{10}$'`,
    ),
  ],
).enableRLS();

/**
 * Local de un comercio. «Principal» es la sucursal inicial y no se muestra
 * mientras sea la única.
 */
export const branches = pgTable(
  "branches",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    merchantId: uuid("merchant_id")
      .notNull()
      .references(() => merchants.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
    /** La sucursal con la que nació el comercio. No depende del texto del nombre. */
    isInitial: boolean("is_initial").notNull().default(false),
    /** Vacío mientras la sucursal se puede usar. Los cobros históricos se quedan. */
    disabledAt: timestamptz("disabled_at"),
    /** Dirección que ve el cliente al elegir sucursal. */
    address: text("address"),
    /** WhatsApp de esta sucursal. Si falta, se usa el del negocio. */
    whatsappPhone: text("whatsapp_phone"),
    /** Vacío: el menú de esta sucursal no está publicado. */
    menuPublishedAt: timestamptz("menu_published_at"),
    /** Con menú publicado, no acepta pedidos nuevos. */
    ordersPausedAt: timestamptz("orders_paused_at"),
    menuDeliveryEnabled: boolean("menu_delivery_enabled")
      .notNull()
      .default(true),
    menuCodiEnabled: boolean("menu_codi_enabled").notNull().default(true),
    menuCashEnabled: boolean("menu_cash_enabled").notNull().default(true),
    menuTransferEnabled: boolean("menu_transfer_enabled")
      .notNull()
      .default(false),
    menuTransferInstructions: text("menu_transfer_instructions"),
    menuReservationMinutes: integer("menu_reservation_minutes")
      .notNull()
      .default(60),
    ...timestamps,
  },
  (table) => [
    unique("branches_id_merchant_id_key").on(table.id, table.merchantId),
    uniqueIndex("branches_merchant_name_key").on(
      table.merchantId,
      sql`lower(btrim(${table.name}))`,
    ),
    uniqueIndex("branches_one_initial_per_merchant")
      .on(table.merchantId)
      .where(sql`${table.isInitial} = true`),
    check(
      "branches_name_length",
      sql`char_length(btrim(${table.name})) between 2 and 80`,
    ),
    check(
      "branches_address_length",
      sql`${table.address} is null or char_length(btrim(${table.address})) between 2 and 160`,
    ),
    check(
      "branches_whatsapp_phone",
      sql`${table.whatsappPhone} is null or ${table.whatsappPhone} ~ '^[0-9]{10}$'`,
    ),
    check(
      "branches_menu_reservation_minutes",
      sql`${table.menuReservationMinutes} between 16 and 43200`,
    ),
    check(
      "branches_menu_transfer_instructions",
      sql`${table.menuTransferInstructions} is null or char_length(btrim(${table.menuTransferInstructions})) between 1 and 1000`,
    ),
  ],
).enableRLS();

/**
 * Vincula `auth.users` con uno o más comercios. Solo una fila por usuario
 * tiene `is_active`. `branch_id` es la sucursal activa en ese comercio.
 */
export const merchantUsers = pgTable(
  "merchant_users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => authUsers.id, { onDelete: "cascade" }),
    merchantId: uuid("merchant_id")
      .notNull()
      .references(() => merchants.id, { onDelete: "restrict" }),
    /** Comercio que la sesión opera. Como mucho uno por usuario. */
    isActive: boolean("is_active").notNull().default(false),
    /** Sucursal activa de este usuario en este comercio. */
    branchId: uuid("branch_id").notNull(),
    ...timestamps,
  },
  (table) => [
    unique("merchant_users_user_id_merchant_id_key").on(
      table.userId,
      table.merchantId,
    ),
    index("merchant_users_merchant_id_idx").on(table.merchantId),
    uniqueIndex("merchant_users_one_active_per_user")
      .on(table.userId)
      .where(sql`${table.isActive} = true`),
    foreignKey({
      columns: [table.branchId, table.merchantId],
      foreignColumns: [branches.id, branches.merchantId],
      name: "merchant_users_branch_merchant_fkey",
    }).onDelete("restrict"),
  ],
).enableRLS();

/** 1:1 con el comercio. */
export const merchantPreferences = pgTable(
  "merchant_preferences",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    merchantId: uuid("merchant_id")
      .notNull()
      .unique("merchant_preferences_merchant_id_key")
      .references(() => merchants.id, { onDelete: "restrict" }),
    voiceAnnouncementsEnabled: boolean("voice_announcements_enabled")
      .notNull()
      .default(true),
    /** `menu` habla de comandas; `catalog` habla de pedidos. */
    publicCatalogKind: publicCatalogKind("public_catalog_kind")
      .notNull()
      .default("menu"),
    suggestedDepositPercent: integer("suggested_deposit_percent")
      .notNull()
      .default(0),
    deliveryFeeCents: integer("delivery_fee_cents").notNull().default(0),
    ...timestamps,
  },
  (table) => [
    check(
      "merchant_preferences_deposit_percent",
      sql`${table.suggestedDepositPercent} between 0 and 100`,
    ),
    check(
      "merchant_preferences_delivery_fee",
      sql`${table.deliveryFeeCents} between 0 and 999999999`,
    ),
  ],
).enableRLS();
