"use server";

import { redirect } from "next/navigation";
import { getDb } from "@/adapters/db/client";
import { uploadProductPhoto } from "@/adapters/storage/product-photos";
import { loginUrl, productPath, ROUTES } from "@/lib/routes";
import { parseAmountToCents } from "@/modules/charges/amount";
import {
  PRODUCT_PHOTO_MAX_BYTES,
  sniffImageType,
} from "@/modules/catalog/photo";
import {
  adjustOfferStock,
  assignProductToBranch,
  createProduct,
  productPhotoKey,
  setProductArchived,
  setProductPhoto,
  unassignProductFromBranch,
  updateBranchOffer,
  updateProduct,
  type CatalogError,
  type ProductKind,
} from "@/modules/catalog/service";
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

function kindOf(value: FormDataEntryValue | null): ProductKind {
  return value === "bundle" ? "bundle" : "item";
}

function productFields(formData: FormData) {
  const price = parseAmountToCents(String(formData.get("price") ?? ""));
  return {
    name: String(formData.get("productName") ?? ""),
    category: String(formData.get("category") ?? ""),
    description: String(formData.get("description") ?? ""),
    basePriceCents: price.ok ? price.cents : 0,
    kind: kindOf(formData.get("kind")),
    priceError: price.ok ? null : ("invalid_price" as const),
  };
}

function retryNew(error: string, formData: FormData): never {
  const params = new URLSearchParams({ error });
  const name = String(formData.get("productName") ?? "")
    .trim()
    .slice(0, 80);
  if (name) params.set("nombre", name);
  redirect(`${ROUTES.newProduct}?${params.toString()}`);
}

export async function createProductAction(formData: FormData) {
  const context = await requireUser();
  const fields = productFields(formData);
  if (fields.priceError) retryNew(fields.priceError, formData);
  try {
    const result = await createProduct(getDb(), context.merchantId, {
      ...fields,
      description: fields.description.trim() ? fields.description : null,
    });
    if (!result.ok) retryNew(result.error, formData);
    redirect(productPath(result.productId));
  } catch (error) {
    if (isRedirect(error)) throw error;
    retryNew("unavailable", formData);
  }
}

export async function updateProductAction(formData: FormData) {
  const context = await requireUser();
  const productId = String(formData.get("productId") ?? "");
  const fields = productFields(formData);
  const failure = fields.priceError;
  if (!failure) {
    const result = await updateProduct(getDb(), context.merchantId, productId, {
      ...fields,
      description: fields.description.trim() ? fields.description : null,
    });
    if (!result.ok) {
      redirect(productPath(productId) + `?error=${result.error}`);
    }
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

function isRedirect(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    String((error as { digest?: unknown }).digest).startsWith("NEXT_REDIRECT")
  );
}
