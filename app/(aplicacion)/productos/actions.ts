"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getDb } from "@/adapters/db/client";
import { uploadProductPhoto } from "@/adapters/storage/product-photos";
import { loginUrl, productPath, ROUTES } from "@/lib/routes";
import { parseAmountToCents, parseCostToCents } from "@/modules/charges/amount";
import {
  PRODUCT_PHOTO_MAX_BYTES,
  sniffImageType,
} from "@/modules/catalog/photo";
import {
  adjustOfferStock,
  assignProductToBranch,
  createProductWithBranches,
  productPhotoKey,
  setProductArchived,
  setProductPhoto,
  unassignProductFromBranch,
  updateBranchOffer,
  updateProduct,
  type CatalogError,
  type ProductKind,
} from "@/modules/catalog/service";
import { catalogErrorMessage } from "@/components/catalog/messages";
import type { NewProductState } from "@/modules/catalog/new-product-state";
import { resolveMerchantContext } from "@/modules/identity/session";

async function requireUser() {
  const result = await resolveMerchantContext();
  if (result.status === "ok") return result.context;
  redirect(
    loginUrl({
      reason:
        result.status === "no_merchant" ? "sin-comercio" : "sesion-expirada",
    }),
  );
}

function refreshCatalog(productId: string) {
  revalidatePath(ROUTES.products);
  revalidatePath(productPath(productId));
  revalidatePath(ROUTES.caja);
  revalidatePath(ROUTES.menuDesk);
  revalidatePath("/productos/menu/vista");
  revalidatePath("/m/[codigo]", "page");
}

function kindOf(value: FormDataEntryValue | null): ProductKind {
  return value === "bundle" ? "bundle" : "item";
}

function productFields(formData: FormData) {
  const price = parseAmountToCents(String(formData.get("price") ?? ""));
  const rawCost = String(formData.get("cost") ?? "").trim();
  // Vacío = no capturado (margen desconocido); con valor debe ser un costo
  // válido, que a diferencia del precio admite 0.
  const cost = rawCost === "" ? null : parseCostToCents(rawCost);
  return {
    name: String(formData.get("productName") ?? ""),
    category: String(formData.get("category") ?? ""),
    description: String(formData.get("description") ?? ""),
    basePriceCents: price.ok ? price.cents : 0,
    costCents: cost === null ? null : cost.ok ? cost.cents : NaN,
    kind: kindOf(formData.get("kind")),
    priceError: price.ok ? null : ("invalid_price" as const),
    costError: cost !== null && !cost.ok ? ("invalid_cost" as const) : null,
  };
}

export async function createUnifiedProductAction(
  previous: NewProductState,
  formData: FormData,
): Promise<NewProductState> {
  const context = await requireUser();
  const values: Record<string, string[]> = {};
  for (const [key, value] of formData.entries()) {
    if (
      typeof value !== "string" ||
      key.startsWith("$ACTION_") ||
      key.length > 100
    )
      continue;
    (values[key] ??= []).push(value.slice(0, 1000));
  }
  const fail = (code: string): NewProductState => ({
    error: catalogErrorMessage(code) ?? catalogErrorMessage("unavailable"),
    values,
    revision: previous.revision + 1,
  });
  const fields = productFields(formData);
  if (fields.priceError) return fail(fields.priceError);
  if (fields.costError) return fail(fields.costError);
  if (formData.get("kind") !== "item" && formData.get("kind") !== "bundle")
    return fail("invalid_kind");
  const ids = formData.getAll("branch").map(String);
  const assignments = ids.map((branchId) => {
    const trackStock = formData.get(`track-${branchId}`) === "on";
    const raw = String(formData.get(`quantity-${branchId}`) ?? "").trim();
    // Solo las sucursales marcadas llegan aquí: un precio escrito en una
    // sucursal sin seleccionar no se lee ni se envía.
    const useBase = formData.get(`use-base-price-${branchId}`) === "on";
    const rawPrice = String(formData.get(`price-${branchId}`) ?? "");
    const price = useBase ? null : parseAmountToCents(rawPrice);
    return {
      branchId,
      trackStock,
      visiblePublicly: formData.get(`visible-${branchId}`) === "on",
      quantityOnHand: trackStock
        ? /^\d+$/.test(raw)
          ? Number(raw)
          : NaN
        : null,
      priceCentsOverride: price === null ? null : price.ok ? price.cents : NaN,
    };
  });
  // Se rechaza antes de abrir la transacción: ninguna oferta se escribe si
  // una sucursal seleccionada tiene precio propio inválido.
  if (assignments.some((a) => Number.isNaN(a.priceCentsOverride)))
    return fail("invalid_branch_price");
  let productId: string;
  try {
    const result = await createProductWithBranches(
      getDb(),
      context.merchantId,
      context.userId,
      String(formData.get("idempotencyKey") ?? ""),
      {
        ...fields,
        description: fields.description.trim() ? fields.description : null,
      },
      assignments,
    );
    if (!result.ok) return fail(result.error);
    productId = result.productId;
  } catch {
    return fail("unavailable");
  }
  refreshCatalog(productId);
  redirect(productPath(productId));
}

export async function updateProductAction(formData: FormData) {
  const context = await requireUser();
  const productId = String(formData.get("productId") ?? "");
  const fields = productFields(formData);
  const failure = fields.priceError ?? fields.costError;
  if (!failure) {
    const result = await updateProduct(getDb(), context.merchantId, productId, {
      ...fields,
      description: fields.description.trim() ? fields.description : null,
    });
    if (!result.ok) {
      redirect(productPath(productId) + `?error=${result.error}`);
    }
    refreshCatalog(productId);
    redirect(productPath(productId));
  }
  redirect(productPath(productId) + `?error=${failure}`);
}

export async function archiveProductAction(formData: FormData) {
  const context = await requireUser();
  const productId = String(formData.get("productId") ?? "");
  const archived = formData.get("archived") === "true";
  const result = await setProductArchived(
    getDb(),
    context.merchantId,
    productId,
    archived,
  );
  if (!result.ok) redirect(productPath(productId) + `?error=${result.error}`);
  refreshCatalog(productId);
  redirect(archived ? ROUTES.products : productPath(productId));
}

export async function uploadPhotoAction(formData: FormData) {
  const context = await requireUser();
  const productId = String(formData.get("productId") ?? "");
  const file = formData.get("photo");
  if (
    !(file instanceof File) ||
    file.size === 0 ||
    file.size > PRODUCT_PHOTO_MAX_BYTES
  ) {
    redirect(productPath(productId) + "?error=photo_rejected");
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const sniffed = sniffImageType(bytes);
  if (!sniffed) {
    redirect(productPath(productId) + "?error=photo_rejected");
  }
  const objectKey = productPhotoKey(context.merchantId, productId);
  const uploaded = await uploadProductPhoto({
    objectKey,
    bytes,
  });
  if (!uploaded.ok) {
    const code =
      uploaded.error === "rejected" ? "photo_rejected" : "photo_unavailable";
    redirect(productPath(productId) + `?error=${code}`);
  }
  const saved = await setProductPhoto(
    getDb(),
    context.merchantId,
    productId,
    objectKey,
  );
  if (saved.ok) refreshCatalog(productId);
  redirect(productPath(productId) + (saved.ok ? "" : `?error=${saved.error}`));
}

export async function assignBranchAction(formData: FormData) {
  const context = await requireUser();
  const productId = String(formData.get("productId") ?? "");
  const branchId = String(formData.get("branchId") ?? "");
  const result = await assignProductToBranch(
    getDb(),
    context.merchantId,
    productId,
    branchId,
  );
  if (result.ok) refreshCatalog(productId);
  redirect(offerRedirect(productId, branchId, result));
}

export async function unassignBranchAction(formData: FormData) {
  const context = await requireUser();
  const productId = String(formData.get("productId") ?? "");
  const branchId = String(formData.get("branchId") ?? "");
  const result = await unassignProductFromBranch(
    getDb(),
    context.merchantId,
    productId,
    branchId,
  );
  if (result.ok) refreshCatalog(productId);
  redirect(offerRedirect(productId, branchId, result));
}

export async function updateOfferAction(formData: FormData) {
  const context = await requireUser();
  const productId = String(formData.get("productId") ?? "");
  const branchId = String(formData.get("branchId") ?? "");
  const useBase = formData.get("useBasePrice") === "on";
  const parsed = parseAmountToCents(String(formData.get("price") ?? ""));
  const priceCentsOverride = useBase ? null : parsed.ok ? parsed.cents : 0;
  if (!useBase && !parsed.ok) {
    redirect(
      offerRedirect(productId, branchId, { ok: false, error: "invalid_price" }),
    );
  }
  const availability =
    formData.get("availability") === "sold_out" ? "sold_out" : "available";
  const result = await updateBranchOffer(
    getDb(),
    context.merchantId,
    productId,
    branchId,
    {
      availability,
      priceCentsOverride,
      trackStock: formData.get("trackStock") === "on",
      visiblePublicly: formData.get("visiblePublicly") === "on",
    },
  );
  if (result.ok) refreshCatalog(productId);
  redirect(offerRedirect(productId, branchId, result));
}

export async function adjustStockAction(formData: FormData) {
  const context = await requireUser();
  const productId = String(formData.get("productId") ?? "");
  const branchId = String(formData.get("branchId") ?? "");
  const delta = Number(String(formData.get("delta") ?? ""));
  const result = await adjustOfferStock(getDb(), {
    merchantId: context.merchantId,
    productId,
    branchId,
    delta,
    reason: String(formData.get("reason") ?? ""),
    userId: context.userId,
  });
  if (result.ok) refreshCatalog(productId);
  redirect(offerRedirect(productId, branchId, result));
}

function offerRedirect(
  productId: string,
  branchId: string,
  result: { ok: true } | { ok: false; error: CatalogError },
): string {
  const params = new URLSearchParams({ sucursal: branchId });
  if (!result.ok) params.set("error", result.error);
  return `${productPath(productId)}?${params.toString()}`;
}
