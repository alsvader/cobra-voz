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
  uuid,
} from "drizzle-orm/pg-core";
import { timestamps, timestamptz } from "./columns";
import { fulfillmentStatus, reservationStatus, saleOrigin } from "./enums";
import { branches, merchants } from "./merchants";
import { charges } from "./billing";
import { products } from "./catalog";
import { authUsers } from "drizzle-orm/supabase";

/**
 * Pedido aceptado al iniciar el cobro. El borrador del carrito no se guarda.
 * `menu` existe para que el menú reutilice la misma reserva.
 */
export const saleOrders = pgTable(
  "sale_orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    merchantId: uuid("merchant_id")
      .notNull()
      .references(() => merchants.id, { onDelete: "restrict" }),
    branchId: uuid("branch_id").notNull(),
    /** Vacío solo entre apartar y crear el cobro. Luego es único. */
    chargeId: uuid("charge_id").references(() => charges.id, {
      onDelete: "restrict",
    }),
    /** Los pedidos nuevos enlazan la intención antes de contactar al proveedor. */
    atomicChargeLink: boolean("atomic_charge_link").notNull().default(false),
    origin: saleOrigin("origin").notNull().default("caja"),
    totalCents: integer("total_cents").notNull(),
    paymentMethod: text("payment_method").notNull().default("codi"),
    transferInstructions: text("transfer_instructions"),
    deliveryMethod: text("delivery_method").notNull().default("pickup"),
    deliveryAddress: text("delivery_address"),
    deliveryFeeCents: integer("delivery_fee_cents").notNull().default(0),
    suggestedDepositCents: integer("suggested_deposit_cents")
      .notNull()
      .default(0),
    reservationStatus: reservationStatus("reservation_status")
      .notNull()
      .default("none"),
    reservationExpiresAt: timestamptz("reservation_expires_at"),
    idempotencyKey: text("idempotency_key").notNull(),
    /** Instante en que el operador eligió el primer artículo. Vacío si no llegó. */
    cartStartedAt: timestamptz("cart_started_at"),
    /** Veces que el servidor rechazó el total antes de este cobro. */
    priceCorrections: integer("price_corrections").notNull().default(0),
    /** WhatsApp del cliente. Obligatorio en un pedido de menú. */
    customerWhatsapp: text("customer_whatsapp"),
    customerName: text("customer_name"),
    /** Acceso al seguimiento. Distinto del folio de mostrador. */
    publicAccessToken: text("public_access_token"),
    /** `pending` no entra a cocina. Confirmado nace al conciliar el menú. */
    fulfillmentStatus: fulfillmentStatus("fulfillment_status")
      .notNull()
      .default("pending"),
    confirmedAt: timestamptz("confirmed_at"),
    preparingAt: timestamptz("preparing_at"),
    readyAt: timestamptz("ready_at"),
    deliveredAt: timestamptz("delivered_at"),
    cancelledAt: timestamptz("cancelled_at"),
    ...timestamps,
  },
  (table) => [
    unique("sale_orders_merchant_idempotency_key").on(
      table.merchantId,
      table.idempotencyKey,
    ),
    unique("sale_orders_charge_id_key").on(table.chargeId),
    index("sale_orders_reservation_idx").on(table.reservationStatus),
    foreignKey({
      columns: [table.branchId, table.merchantId],
      foreignColumns: [branches.id, branches.merchantId],
      name: "sale_orders_branch_merchant_fkey",
    }).onDelete("restrict"),
    check("sale_orders_total_positive", sql`${table.totalCents} > 0`),
    check(
      "sale_orders_payment_method",
      sql`${table.paymentMethod} in ('codi', 'cash', 'transfer', 'pending')`,
    ),
    check(
      "sale_orders_delivery_method",
      sql`${table.deliveryMethod} in ('pickup', 'delivery')`,
    ),
    check(
      "sale_orders_delivery_address",
      sql`${table.deliveryMethod} <> 'delivery' or (${table.deliveryAddress} is not null and length(btrim(${table.deliveryAddress})) between 2 and 500)`,
    ),
    check(
      "sale_orders_delivery_fee",
      sql`${table.deliveryFeeCents} >= 0 and ${table.deliveryFeeCents} <= ${table.totalCents}`,
    ),
    check(
      "sale_orders_deposit",
      sql`${table.suggestedDepositCents} >= 0 and ${table.suggestedDepositCents} <= ${table.totalCents}`,
    ),
    check(
      "sale_orders_held_has_expiry",
      sql`${table.reservationStatus} <> 'held' OR ${table.reservationExpiresAt} IS NOT NULL`,
    ),
    check(
      "sale_orders_price_corrections_nonnegative",
      sql`${table.priceCorrections} >= 0`,
    ),
    unique("sale_orders_public_access_token_key").on(table.publicAccessToken),
    check(
      "sale_orders_customer_whatsapp",
      sql`${table.customerWhatsapp} is null or ${table.customerWhatsapp} ~ '^[0-9]{10}$'`,
    ),
    check(
      "sale_orders_public_access_token",
      sql`${table.publicAccessToken} is null or ${table.publicAccessToken} ~ '^[0-9a-f]{32}$'`,
    ),
    check(
      "sale_orders_menu_has_contact",
      sql`${table.origin} <> 'menu' or (${table.customerWhatsapp} is not null and ${table.publicAccessToken} is not null)`,
    ),
    check(
      "sale_orders_fulfillment_times",
      sql`(
        ${table.fulfillmentStatus} = 'pending'
        and ${table.confirmedAt} is null
        and ${table.preparingAt} is null
        and ${table.readyAt} is null
        and ${table.deliveredAt} is null
      ) or (
        ${table.fulfillmentStatus} = 'confirmed'
        and ${table.confirmedAt} is not null
        and ${table.preparingAt} is null
        and ${table.readyAt} is null
        and ${table.deliveredAt} is null
      ) or (
        ${table.fulfillmentStatus} = 'preparing'
        and ${table.confirmedAt} is not null
        and ${table.preparingAt} is not null
        and ${table.readyAt} is null
        and ${table.deliveredAt} is null
      ) or (
        ${table.fulfillmentStatus} = 'ready'
        and ${table.confirmedAt} is not null
        and ${table.readyAt} is not null
        and ${table.deliveredAt} is null
      ) or (
        ${table.fulfillmentStatus} = 'delivered'
        and ${table.confirmedAt} is not null
        and ${table.readyAt} is not null
        and ${table.deliveredAt} is not null
      )`,
    ),
  ],
).enableRLS();

/** Abonos registrados por el comercio; distintos de pagos conciliados de CoDi. */
export const menuManualPayments = pgTable(
  "menu_manual_payments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    saleOrderId: uuid("sale_order_id")
      .notNull()
      .references(() => saleOrders.id, { onDelete: "restrict" }),
    amountCents: integer("amount_cents").notNull(),
    method: text("method").notNull(),
    tenderedCents: integer("tendered_cents"),
    changeCents: integer("change_cents"),
    recordedBy: uuid("recorded_by").references(() => authUsers.id, {
      onDelete: "set null",
    }),
    idempotencyKey: text("idempotency_key").notNull(),
    ...timestamps,
  },
  (table) => [
    unique("menu_manual_payments_order_key").on(
      table.saleOrderId,
      table.idempotencyKey,
    ),
    check(
      "menu_manual_payments_cash_change",
      sql`(${table.tenderedCents} is null and ${table.changeCents} is null) or (${table.method} = 'cash' and ${table.tenderedCents} is not null and ${table.changeCents} is not null and ${table.changeCents} >= 0 and ${table.tenderedCents}::bigint = ${table.amountCents}::bigint + ${table.changeCents}::bigint)`,
    ),
    check("menu_manual_payments_amount", sql`${table.amountCents} > 0`),
    check(
      "menu_manual_payments_method",
      sql`${table.method} in ('cash', 'transfer')`,
    ),
  ],
).enableRLS();

/** Renglón tal como se vendió. Editar el producto no lo cambia. */
export const saleLines = pgTable(
  "sale_lines",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    saleOrderId: uuid("sale_order_id")
      .notNull()
      .references(() => saleOrders.id, { onDelete: "restrict" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict" }),
    nameSnapshot: text("name_snapshot").notNull(),
    quantity: integer("quantity").notNull(),
    unitPriceCents: integer("unit_price_cents").notNull(),
    lineTotalCents: integer("line_total_cents").notNull(),
    /**
     * Costo congelado al vender. Si el costo del producto sube después, el
     * margen de esta venta no cambia. `null` = no se conocía el costo.
     */
    unitCostCents: integer("unit_cost_cents"),
    trackStock: boolean("track_stock").notNull(),
    position: integer("position").notNull(),
  },
  (table) => [
    index("sale_lines_order_idx").on(table.saleOrderId, table.position),
    check("sale_lines_quantity_positive", sql`${table.quantity} > 0`),
    check("sale_lines_unit_price_positive", sql`${table.unitPriceCents} > 0`),
    check(
      "sale_lines_unit_cost_non_negative",
      sql`${table.unitCostCents} is null or (${table.unitCostCents} >= 0 and ${table.unitCostCents} <= 99999999)`,
    ),
    check(
      "sale_lines_total_matches",
      sql`${table.lineTotalCents} = ${table.quantity} * ${table.unitPriceCents}`,
    ),
    check(
      "sale_lines_name_length",
      sql`char_length(btrim(${table.nameSnapshot})) between 2 and 80`,
    ),
  ],
).enableRLS();
