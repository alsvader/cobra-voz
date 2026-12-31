import { and, asc, eq, isNull, isNotNull } from "drizzle-orm";
import type { Database } from "@/adapters/db/create-db";
import {
  branchOffers,
  branches,
  merchantPreferences,
  merchants,
  productCategories,
  products,
} from "@/adapters/db/schema";
import { effectivePriceCents } from "@/modules/catalog/service";
import { normalizeMxPhone } from "@/modules/charges/phone";
import type { CatalogKind } from "./labels";
import { releaseDueManualReservations } from "@/modules/register/reservation";

const PUBLIC_CODE = /^[0-9a-f]{32}$/;
const ADDRESS_MIN = 2;
const ADDRESS_MAX = 160;

export type MenuError =
  | "not_found"
  | "invalid_phone"
  | "invalid_address"
  | "invalid_kind"
  | "invalid_deposit_percent"
  | "invalid_delivery_fee"
  | "invalid_transfer_instructions"
  | "invalid_reservation"
  | "invalid_payment_options";

export type PublicBranch = {
  menuDeliveryEnabled?: boolean;
  menuCodiEnabled?: boolean;
  menuCashEnabled?: boolean;
  menuTransferEnabled?: boolean;
  menuTransferInstructions?: string | null;
  menuReservationMinutes?: number;
  id: string;
  name: string;
  address: string | null;
  ordersPaused: boolean;
};

export type PublicOffer = {
  productId: string;
  name: string;
  category: string;
  description: string | null;
  priceCents: number;
  /** Agotado a mano o sin unidades libres. */
  soldOut: boolean;
  availableUnits: number | null;
  hasPhoto: boolean;
};

export type PublicMenu =
  | { kind: "missing" }
  | { kind: "unavailable"; merchantName: string }
  | {
      kind: "choose";
      merchantName: string;
      catalogKind: CatalogKind;
      publicCode: string;
      branches: PublicBranch[];
    }
  | {
      kind: "open";
      merchantName: string;
      hasLogo: boolean;
      hasBanner: boolean;
      festiveEnabled: boolean;
      catalogKind: CatalogKind;
      publicCode: string;
      branches: PublicBranch[];
      branch: PublicBranch;
      offers: PublicOffer[];
      suggestedDepositPercent?: number;
      deliveryFeeCents?: number;
    };

export type MenuBranchDesk = {
  menuDeliveryEnabled: boolean;
  menuCodiEnabled: boolean;
  menuCashEnabled: boolean;
  menuTransferEnabled: boolean;
  menuTransferInstructions: string | null;
  menuReservationMinutes: number;
  id: string;
  name: string;
  address: string | null;
  whatsappPhone: string | null;
  published: boolean;
  ordersPaused: boolean;
  disabled: boolean;
};

export type MenuDesk = {
  festiveEnabled: boolean;
  hasLogo: boolean;
  hasBanner: boolean;
  publicCode: string;
  publicSlug: string;
  merchantName: string;
  whatsappPhone: string | null;
  catalogKind: CatalogKind;
  suggestedDepositPercent: number;
  deliveryFeeCents: number;
  branches: MenuBranchDesk[];
};

type BranchRow = {
  menuDeliveryEnabled: boolean;
  menuCodiEnabled: boolean;
  menuCashEnabled: boolean;
  menuTransferEnabled: boolean;
  menuTransferInstructions: string | null;
  menuReservationMinutes: number;
  id: string;
  name: string;
  address: string | null;
  ordersPausedAt: Date | null;
};

function asCatalogKind(value: string | null | undefined): CatalogKind {
  return value === "catalog" ? "catalog" : "menu";
}

export function parseMenuPhone(
  raw: string,
): { ok: true; phone: string | null } | { ok: false; error: "invalid_phone" } {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, phone: null };
  const phone = normalizeMxPhone(trimmed);
  if (!phone) return { ok: false, error: "invalid_phone" };
  return { ok: true, phone };
}

export function parseMenuAddress(
  raw: string,
):
  | { ok: true; address: string | null }
  | { ok: false; error: "invalid_address" } {
  const address = raw.trim();
  if (!address) return { ok: true, address: null };
  if (address.length < ADDRESS_MIN || address.length > ADDRESS_MAX) {
    return { ok: false, error: "invalid_address" };
  }
  return { ok: true, address };
}

/**
 * Importes opcionales del negocio: vacío vale 0. El anticipo es un porcentaje
 * entero de 0 a 100; el costo de entrega, pesos con hasta dos decimales.
 */
export function parseMenuAmounts(input: {
  suggestedDepositPercent?: string;
  deliveryFee?: string;
}):
  | { ok: true; suggestedDepositPercent: number; deliveryFeeCents: number }
  | { ok: false; error: "invalid_deposit_percent" | "invalid_delivery_fee" } {
  const percent = input.suggestedDepositPercent?.trim() ?? "";
  const fee = input.deliveryFee?.trim() ?? "";
  if (percent !== "" && !/^(?:100|[0-9]{1,2})$/.test(percent))
    return { ok: false, error: "invalid_deposit_percent" };
  if (fee !== "" && !/^\d{1,7}(?:\.\d{1,2})?$/.test(fee))
    return { ok: false, error: "invalid_delivery_fee" };
  const [whole, fraction = ""] = (fee === "" ? "0" : fee).split(".");
  return {
    ok: true,
    suggestedDepositPercent: percent === "" ? 0 : Number(percent),
    deliveryFeeCents: Number(whole) * 100 + Number(fraction.padEnd(2, "0")),
  };
}

/** Opciones de pedido de una sucursal; cada regla tiene su propio error. */
export function checkBranchOrderSettings(input: {
  menuCodiEnabled?: boolean;
  menuCashEnabled?: boolean;
  menuTransferEnabled?: boolean;
  menuTransferInstructions?: string;
  menuReservationMinutes?: number;
}):
  | { ok: true; instructions: string }
  | {
      ok: false;
      error:
        | "invalid_transfer_instructions"
        | "invalid_reservation"
        | "invalid_payment_options";
    } {
  const instructions = input.menuTransferInstructions?.trim() ?? "";
  if (instructions.length > 1000)
    return { ok: false, error: "invalid_transfer_instructions" };
  if (input.menuTransferEnabled && !instructions)
    return { ok: false, error: "invalid_transfer_instructions" };
  if (
    input.menuReservationMinutes !== undefined &&
    (!Number.isInteger(input.menuReservationMinutes) ||
      input.menuReservationMinutes < 16 ||
      input.menuReservationMinutes > 43200)
  )
    return { ok: false, error: "invalid_reservation" };
  if (
    input.menuCodiEnabled === false &&
    input.menuCashEnabled === false &&
    input.menuTransferEnabled === false
  )
    return { ok: false, error: "invalid_payment_options" };
  return { ok: true, instructions };
}

function toBranch(row: BranchRow): PublicBranch {
  return {
    id: row.id,
    name: row.name,
    address: row.address,
    ordersPaused: row.ordersPausedAt != null,
    menuDeliveryEnabled: row.menuDeliveryEnabled,
    menuCodiEnabled: row.menuCodiEnabled,
    menuCashEnabled: row.menuCashEnabled,
    menuTransferEnabled: row.menuTransferEnabled,
    menuTransferInstructions: row.menuTransferInstructions,
    menuReservationMinutes: row.menuReservationMinutes,
  };
}

export function publishedBranchCondition(merchantId: string) {
  return and(
    eq(branches.merchantId, merchantId),
    isNull(branches.disabledAt),
    isNotNull(branches.menuPublishedAt),
  );
}

async function publishedBranches(
  db: Database,
  merchantId: string,
): Promise<BranchRow[]> {
  return db
    .select({
      id: branches.id,
      name: branches.name,
      address: branches.address,
      ordersPausedAt: branches.ordersPausedAt,
      menuDeliveryEnabled: branches.menuDeliveryEnabled,
      menuCodiEnabled: branches.menuCodiEnabled,
      menuCashEnabled: branches.menuCashEnabled,
      menuTransferEnabled: branches.menuTransferEnabled,
      menuTransferInstructions: branches.menuTransferInstructions,
      menuReservationMinutes: branches.menuReservationMinutes,
    })
    .from(branches)
    .where(publishedBranchCondition(merchantId))
    .orderBy(asc(branches.name), asc(branches.id));
}

async function publicOffers(
  db: Database,
  merchantId: string,
  branchId: string,
): Promise<PublicOffer[]> {
  const rows = await db
    .select({
      productId: products.id,
      name: products.name,
      category: productCategories.name,
      description: products.description,
      basePriceCents: products.basePriceCents,
      priceCentsOverride: branchOffers.priceCentsOverride,
      availability: branchOffers.availability,
      trackStock: branchOffers.trackStock,
      quantityOnHand: branchOffers.quantityOnHand,
      quantityReserved: branchOffers.quantityReserved,
      photoObjectKey: products.photoObjectKey,
    })
    .from(branchOffers)
    .innerJoin(products, eq(products.id, branchOffers.productId))
    .innerJoin(productCategories, eq(productCategories.id, products.categoryId))
    .where(
      and(
        eq(branchOffers.merchantId, merchantId),
        eq(branchOffers.branchId, branchId),
        eq(branchOffers.visiblePublicly, true),
        isNull(products.archivedAt),
      ),
    )
    .orderBy(asc(productCategories.name), asc(products.name));

  return rows.map((row) => {
    const availableUnits = row.trackStock
      ? (row.quantityOnHand ?? 0) - row.quantityReserved
      : null;
    const soldOut =
      row.availability === "sold_out" ||
      (availableUnits != null && availableUnits <= 0);
    return {
      productId: row.productId,
      name: row.name,
      category: row.category,
      description: row.description,
      priceCents: effectivePriceCents(
        row.basePriceCents,
        row.priceCentsOverride,
      ),
      soldOut,
      availableUnits,
      hasPhoto: row.photoObjectKey != null,
    };
  });
}

/**
 * Menú que ve quien abre el enlace del negocio.
 * Cero sucursales publicadas: no disponible. Una: su oferta. Varias: elige.
 */
export async function getPublicMenu(
  db: Database,
  publicCode: string,
  branchId?: string | null,
): Promise<PublicMenu> {
  if (!PUBLIC_CODE.test(publicCode)) return { kind: "missing" };

  const [merchant] = await db
    .select({
      id: merchants.id,
      name: merchants.name,
      logo: merchants.menuLogoKey,
      banner: merchants.menuBannerKey,
      festiveEnabled: merchants.menuFestiveEnabled,
      catalogKind: merchantPreferences.publicCatalogKind,
      suggestedDepositPercent: merchantPreferences.suggestedDepositPercent,
      deliveryFeeCents: merchantPreferences.deliveryFeeCents,
    })
    .from(merchants)
    .leftJoin(
      merchantPreferences,
      eq(merchantPreferences.merchantId, merchants.id),
    )
    .where(
      and(eq(merchants.publicCode, publicCode), isNull(merchants.disabledAt)),
    )
    .limit(1);
  if (!merchant) return { kind: "missing" };
  await releaseDueManualReservations(db, merchant.id);

  const catalogKind = asCatalogKind(merchant.catalogKind);
  const rows = await publishedBranches(db, merchant.id);
  const cards = rows.map(toBranch);
  if (cards.length === 0) {
    return { kind: "unavailable", merchantName: merchant.name };
  }

  const selected =
    cards.length === 1
      ? cards[0]
      : cards.find((branch) => branch.id === branchId);
  if (!selected) {
    return {
      kind: "choose",
      merchantName: merchant.name,
      catalogKind,
      publicCode,
      branches: cards,
    };
  }

  return {
    kind: "open",
    merchantName: merchant.name,
    hasLogo: !!merchant.logo,
    hasBanner: !!merchant.banner,
    festiveEnabled: merchant.festiveEnabled,
    catalogKind,
    publicCode,
    branches: cards,
    branch: selected,
    offers: await publicOffers(db, merchant.id, selected.id),
    suggestedDepositPercent: merchant.suggestedDepositPercent ?? 0,
    deliveryFeeCents: merchant.deliveryFeeCents ?? 0,
  };
}

/** Oferta visible de una sucursal del comercio, aunque el menú no esté publicado. */
export async function previewBranchOffers(
  db: Database,
  merchantId: string,
  branchId: string,
): Promise<{ branch: PublicBranch; offers: PublicOffer[] } | null> {
  const [branch] = await db
    .select({
      id: branches.id,
      name: branches.name,
      address: branches.address,
      ordersPausedAt: branches.ordersPausedAt,
      menuDeliveryEnabled: branches.menuDeliveryEnabled,
      menuCodiEnabled: branches.menuCodiEnabled,
      menuCashEnabled: branches.menuCashEnabled,
      menuTransferEnabled: branches.menuTransferEnabled,
      menuTransferInstructions: branches.menuTransferInstructions,
      menuReservationMinutes: branches.menuReservationMinutes,
    })
    .from(branches)
    .where(
      and(
        eq(branches.id, branchId),
        eq(branches.merchantId, merchantId),
        isNull(branches.disabledAt),
      ),
    )
    .limit(1);
  if (!branch) return null;
  return {
    branch: toBranch(branch),
    offers: await publicOffers(db, merchantId, branch.id),
  };
}

/** La foto solo sale si el producto está en alguna sucursal publicada. */
export async function publicPhotoKey(
  db: Database,
  publicCode: string,
  productId: string,
): Promise<string | null> {
  if (!PUBLIC_CODE.test(publicCode)) return null;
  const [row] = await db
    .select({ photoObjectKey: products.photoObjectKey })
    .from(products)
    .innerJoin(branchOffers, eq(branchOffers.productId, products.id))
    .innerJoin(branches, eq(branches.id, branchOffers.branchId))
    .innerJoin(merchants, eq(merchants.id, products.merchantId))
    .where(
      and(
        eq(merchants.publicCode, publicCode),
        isNull(merchants.disabledAt),
        eq(products.id, productId),
        isNull(products.archivedAt),
        eq(branchOffers.visiblePublicly, true),
        isNull(branches.disabledAt),
        isNotNull(branches.menuPublishedAt),
      ),
    )
    .limit(1);
  return row?.photoObjectKey ?? null;
}

export async function getMenuDesk(
  db: Database,
  merchantId: string,
): Promise<MenuDesk | null> {
  const [merchant] = await db
    .select({
      publicCode: merchants.publicCode,
      publicSlug: merchants.publicSlug,
      name: merchants.name,
      logo: merchants.menuLogoKey,
      banner: merchants.menuBannerKey,
      festiveEnabled: merchants.menuFestiveEnabled,
      whatsappPhone: merchants.whatsappPhone,
      catalogKind: merchantPreferences.publicCatalogKind,
      suggestedDepositPercent: merchantPreferences.suggestedDepositPercent,
      deliveryFeeCents: merchantPreferences.deliveryFeeCents,
    })
    .from(merchants)
    .leftJoin(
      merchantPreferences,
      eq(merchantPreferences.merchantId, merchants.id),
    )
    .where(eq(merchants.id, merchantId))
    .limit(1);
  if (!merchant) return null;

  const rows = await db
    .select({
      id: branches.id,
      name: branches.name,
      address: branches.address,
      whatsappPhone: branches.whatsappPhone,
      menuPublishedAt: branches.menuPublishedAt,
      ordersPausedAt: branches.ordersPausedAt,
      menuDeliveryEnabled: branches.menuDeliveryEnabled,
      menuCodiEnabled: branches.menuCodiEnabled,
      menuCashEnabled: branches.menuCashEnabled,
      menuTransferEnabled: branches.menuTransferEnabled,
      menuTransferInstructions: branches.menuTransferInstructions,
      menuReservationMinutes: branches.menuReservationMinutes,

      disabledAt: branches.disabledAt,
    })
    .from(branches)
    .where(eq(branches.merchantId, merchantId))
    .orderBy(asc(branches.name), asc(branches.id));

  return {
    publicCode: merchant.publicCode,
    publicSlug: merchant.publicSlug,
    hasLogo: !!merchant.logo,
    hasBanner: !!merchant.banner,
    festiveEnabled: merchant.festiveEnabled,
    merchantName: merchant.name,
    whatsappPhone: merchant.whatsappPhone,
    catalogKind: asCatalogKind(merchant.catalogKind),
    suggestedDepositPercent: merchant.suggestedDepositPercent ?? 0,
    deliveryFeeCents: merchant.deliveryFeeCents ?? 0,
    branches: rows.map((row) => ({
      id: row.id,
      name: row.name,
      address: row.address,
      whatsappPhone: row.whatsappPhone,
      published: row.menuPublishedAt != null && row.disabledAt == null,
      ordersPaused: row.ordersPausedAt != null,
      disabled: row.disabledAt != null,
      menuDeliveryEnabled: row.menuDeliveryEnabled,
      menuCodiEnabled: row.menuCodiEnabled,
      menuCashEnabled: row.menuCashEnabled,
      menuTransferEnabled: row.menuTransferEnabled,
      menuTransferInstructions: row.menuTransferInstructions,
      menuReservationMinutes: row.menuReservationMinutes,
    })),
  };
}

export async function saveMenuBusiness(
  db: Database,
  merchantId: string,
  input: {
    whatsappPhone: string;
    catalogKind: string;
    suggestedDepositPercent?: string;
    deliveryFee?: string;
  },
): Promise<{ ok: true } | { ok: false; error: MenuError }> {
  if (input.catalogKind !== "menu" && input.catalogKind !== "catalog") {
    return { ok: false, error: "invalid_kind" };
  }
  const phone = parseMenuPhone(input.whatsappPhone);
  if (!phone.ok) return phone;
  const amounts = parseMenuAmounts(input);
  if (!amounts.ok) return amounts;
  const { deliveryFeeCents, suggestedDepositPercent } = amounts;

  const [merchant] = await db
    .update(merchants)
    .set({ whatsappPhone: phone.phone, updatedAt: new Date() })
    .where(eq(merchants.id, merchantId))
    .returning({ id: merchants.id });
  if (!merchant) return { ok: false, error: "not_found" };

  await db
    .insert(merchantPreferences)
    .values({
      merchantId,
      publicCatalogKind: input.catalogKind,
      suggestedDepositPercent,
      deliveryFeeCents,
    })
    .onConflictDoUpdate({
      target: merchantPreferences.merchantId,
      set: {
        publicCatalogKind: input.catalogKind,
        suggestedDepositPercent,
        deliveryFeeCents,
        updatedAt: new Date(),
      },
    });
  return { ok: true };
}

export async function saveBranchPublication(
  db: Database,
  merchantId: string,
  branchId: string,
  input: {
    address: string;
    whatsappPhone: string;
    published: boolean;
    ordersPaused: boolean;
    menuDeliveryEnabled?: boolean;
    menuCodiEnabled?: boolean;
    menuCashEnabled?: boolean;
    menuTransferEnabled?: boolean;
    menuTransferInstructions?: string;
    menuReservationMinutes?: number;
  },
): Promise<{ ok: true } | { ok: false; error: MenuError }> {
  const settings = checkBranchOrderSettings(input);
  if (!settings.ok) return settings;
  const { instructions } = settings;
  const address = parseMenuAddress(input.address);
  if (!address.ok) return address;
  const phone = parseMenuPhone(input.whatsappPhone);
  if (!phone.ok) return phone;

  const [branch] = await db
    .select({
      id: branches.id,
      menuPublishedAt: branches.menuPublishedAt,
      ordersPausedAt: branches.ordersPausedAt,
      disabledAt: branches.disabledAt,
    })
    .from(branches)
    .where(and(eq(branches.id, branchId), eq(branches.merchantId, merchantId)))
    .limit(1);
  if (!branch || branch.disabledAt) return { ok: false, error: "not_found" };

  const published = input.published;
  const now = new Date();
  const [updated] = await db
    .update(branches)
    .set({
      address: address.address,
      ...(input.menuDeliveryEnabled !== undefined
        ? { menuDeliveryEnabled: input.menuDeliveryEnabled }
        : {}),
      ...(input.menuCodiEnabled !== undefined
        ? { menuCodiEnabled: input.menuCodiEnabled }
        : {}),
      ...(input.menuCashEnabled !== undefined
        ? { menuCashEnabled: input.menuCashEnabled }
        : {}),
      ...(input.menuTransferEnabled !== undefined
        ? { menuTransferEnabled: input.menuTransferEnabled }
        : {}),
      ...(input.menuTransferInstructions !== undefined
        ? { menuTransferInstructions: instructions || null }
        : {}),
      ...(input.menuReservationMinutes !== undefined
        ? { menuReservationMinutes: input.menuReservationMinutes }
        : {}),
      whatsappPhone: phone.phone,
      menuPublishedAt: published ? (branch.menuPublishedAt ?? now) : null,
      ordersPausedAt:
        published && input.ordersPaused ? (branch.ordersPausedAt ?? now) : null,
      updatedAt: now,
    })
    .where(eq(branches.id, branch.id))
    .returning({ id: branches.id });
  if (!updated) return { ok: false, error: "not_found" };
  return { ok: true };
}
