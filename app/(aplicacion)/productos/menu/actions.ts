"use server";

import { redirect } from "next/navigation";
import { getDb } from "@/adapters/db/client";
import { loginUrl } from "@/lib/routes";
import {
  saveBranchPublication,
  saveMenuBusiness,
  type MenuError,
} from "@/modules/menu/service";
import { resolveMerchantContext } from "@/modules/identity/session";
import type { MenuSaveState } from "@/components/menu/menu-save-state";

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

type SaveResult =
  | { ok: true; revision: number }
  | { ok: false; error: MenuError; revision: number };

/**
 * El resultado vuelve al formulario y vive en memoria: no se escribe en la
 * URL, así que recargar la página no repite un aviso ya resuelto.
 */
function toState(result: SaveResult): MenuSaveState {
  return {
    error: result.ok ? null : result.error,
    saved: result.ok,
    revision: result.revision,
  };
}

export async function saveMenuBusinessAction(
  previous: MenuSaveState,
  formData: FormData,
): Promise<MenuSaveState> {
  const context = await requireUser();
  const result = await saveMenuBusiness(getDb(), context.merchantId, {
    whatsappPhone: String(formData.get("whatsappPhone") ?? ""),
    catalogKind: String(formData.get("catalogKind") ?? ""),
    suggestedDepositPercent: String(
      formData.get("suggestedDepositPercent") ?? "",
    ),
    deliveryFee: String(formData.get("deliveryFee") ?? ""),
  });
  return toState({ ...result, revision: previous.revision + 1 });
}

export async function saveBranchPublicationAction(
  previous: MenuSaveState,
  formData: FormData,
): Promise<MenuSaveState> {
  const context = await requireUser();
  const branchId = String(formData.get("branchId") ?? "");
  const unit = String(formData.get("menuReservationUnit") ?? "");
  const multiplier =
    unit === "days" ? 1440 : unit === "hours" ? 60 : unit === "minutes" ? 1 : 0;
  const duration = Number(formData.get("menuReservationDuration"));
  const result = await saveBranchPublication(
    getDb(),
    context.merchantId,
    branchId,
    {
      address: String(formData.get("address") ?? ""),
      whatsappPhone: String(formData.get("whatsappPhone") ?? ""),
      published: formData.get("published") === "on",
      ordersPaused: formData.get("ordersPaused") === "on",
      menuDeliveryEnabled: formData.get("menuDeliveryEnabled") === "on",
      menuCodiEnabled: formData.get("menuCodiEnabled") === "on",
      menuCashEnabled: formData.get("menuCashEnabled") === "on",
      menuTransferEnabled: formData.get("menuTransferEnabled") === "on",
      menuTransferInstructions: String(
        formData.get("menuTransferInstructions") ?? "",
      ),
      menuReservationMinutes: duration * multiplier,
    },
  );
  return toState({ ...result, revision: previous.revision + 1 });
}
