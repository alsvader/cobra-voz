"use server";

import { redirect } from "next/navigation";
import { getDb } from "@/adapters/db/client";
import { loginUrl, ROUTES } from "@/lib/routes";
import { createCategory, renameCategory } from "@/modules/catalog/service";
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

function failurePath(error: string, name: string): string {
  const params = new URLSearchParams({ error });
  const trimmed = name.trim().slice(0, 40);
  if (trimmed) params.set("nombre", trimmed);
  return `${ROUTES.categories}?${params.toString()}`;
}

export async function createCategoryAction(formData: FormData) {
  const context = await requireUser();
  const name = String(formData.get("name") ?? "");
  try {
    const result = await createCategory(getDb(), context.merchantId, name);
    if (!result.ok) redirect(failurePath(result.error, name));
    redirect(ROUTES.categories);
  } catch (error) {
    if (isRedirect(error)) throw error;
    redirect(failurePath("unavailable", name));
  }
}

export async function renameCategoryAction(formData: FormData) {
  const context = await requireUser();
  const categoryId = String(formData.get("categoryId") ?? "");
  const name = String(formData.get("name") ?? "");
  try {
    const result = await renameCategory(
      getDb(),
      context.merchantId,
      categoryId,
      name,
    );
    if (!result.ok) redirect(failurePath(result.error, name));
    redirect(ROUTES.categories);
  } catch (error) {
    if (isRedirect(error)) throw error;
    redirect(failurePath("unavailable", name));
  }
}

function isRedirect(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    String((error as { digest?: unknown }).digest).startsWith("NEXT_REDIRECT")
  );
}
