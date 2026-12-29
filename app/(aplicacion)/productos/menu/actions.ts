"use server";

import { redirect } from "next/navigation";
import { getDb } from "@/adapters/db/client";
import { loginUrl, ROUTES } from "@/lib/routes";
import {
  saveBranchPublication,
  saveMenuBusiness,
} from "@/modules/menu/service";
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

function back(error?: string, branchId?: string): never {
  const params = new URLSearchParams();
  if (error) params.set("error", error);
  if (branchId) params.set("sucursal", branchId);
  const query = params.toString();
  const path = query ? `${ROUTES.menuDesk}?${query}` : ROUTES.menuDesk;
  redirect(path);
}

export async function saveMenuBusinessAction(formData: FormData) {
  const context = await requireUser();
  const result = await saveMenuBusiness(getDb(), context.merchantId, {
    whatsappPhone: String(formData.get("whatsappPhone") ?? ""),
    catalogKind: String(formData.get("catalogKind") ?? ""),
    suggestedDepositPercent: String(
      formData.get("suggestedDepositPercent") ?? "0",
    ),
    deliveryFee: String(formData.get("deliveryFee") ?? "0"),
  });
  if (!result.ok) back(result.error);
  redirect(`${ROUTES.menuDesk}?guardado=negocio`);
}

export async function saveBranchPublicationAction(formData: FormData) {
  const context = await requireUser();
  const branchId = String(formData.get("branchId") ?? "");
  const result = await saveBranchPublication(
    getDb(),
    context.merchantId,
    branchId,
    {
      address: String(formData.get("address") ?? ""),
      whatsappPhone: String(formData.get("whatsappPhone") ?? ""),
      published: formData.get("published") === "on",
      ordersPaused: formData.get("ordersPaused") === "on",
    },
  );
  if (!result.ok) back(result.error, branchId);
  back(undefined, branchId);
}
