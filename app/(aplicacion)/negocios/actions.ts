"use server";

import { redirect } from "next/navigation";
import { getDb } from "@/adapters/db/client";
import {
  businessesPath,
  destinationAfterSwitch,
  loginUrl,
  ROUTES,
  sanitizeNextPath,
} from "@/lib/routes";
import { resolveMerchantContext } from "@/modules/identity/session";
import {
  activateMerchantForUser,
  setMerchantEnabledForUser,
} from "@/modules/identity/merchant-access";
import { renameMerchantForMember } from "@/modules/merchant/service";
import {
  insertAdditionalMerchant,
  type AdditionalMerchantError,
} from "@/modules/identity/register";
import { sharedBankAccountId } from "@/modules/merchant/shared-account";

type CreateMerchantError = AdditionalMerchantError | "unavailable";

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

export async function switchMerchantAction(formData: FormData) {
  const context = await requireUser();
  const merchantId = String(formData.get("merchantId") ?? "");
  const desde = String(formData.get("desde") ?? "");
  const activated = await activateMerchantForUser(
    getDb(),
    context.userId,
    merchantId,
  );
  if (!activated) redirect(businessesPath(desde));
  redirect(destinationAfterSwitch(desde));
}

function retryNewBusiness(input: {
  desde: string;
  name: string;
  error: CreateMerchantError;
}) {
  const params = new URLSearchParams();
  const desde = sanitizeNextPath(input.desde);
  if (desde) params.set("desde", desde);
  params.set("error", input.error);
  const name = input.name.trim().slice(0, 80);
  if (name) params.set("nombre", name);
  redirect(`${ROUTES.newBusiness}?${params.toString()}`);
}

export async function createMerchantAction(formData: FormData) {
  const context = await requireUser();
  const name = String(formData.get("name") ?? "");
  const desde = String(formData.get("desde") ?? "");

  let failure: CreateMerchantError | null = null;
  try {
    const result = await insertAdditionalMerchant(getDb(), {
      userId: context.userId,
      name,
      bankAccountId: sharedBankAccountId(process.env),
    });
    if (!result.ok) failure = result.error;
  } catch (error) {
    console.error(
      JSON.stringify({
        event: "additional_merchant_failed",
        code: error instanceof Error ? error.name : "unknown",
      }),
    );
    failure = "unavailable";
  }

  if (failure) retryNewBusiness({ desde, name, error: failure });
  redirect(ROUTES.app);
}

export async function renameMerchantAction(formData: FormData) {
  const context = await requireUser();
  return renameMerchantForMember(
    getDb(),
    context.userId,
    String(formData.get("merchantId") ?? ""),
    String(formData.get("name") ?? ""),
  );
}

export async function setMerchantEnabledAction(formData: FormData) {
  const context = await requireUser();
  return setMerchantEnabledForUser(getDb(), {
    userId: context.userId,
    merchantId: String(formData.get("merchantId") ?? ""),
    enabled: formData.get("enabled") === "true",
  });
}
