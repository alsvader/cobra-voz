"use server";

import { redirect } from "next/navigation";
import { getDb } from "@/adapters/db/client";
import {
  branchesPath,
  destinationAfterSwitch,
  loginUrl,
  ROUTES,
  sanitizeNextPath,
} from "@/lib/routes";
import {
  activateBranchForUser,
  insertAdditionalBranch,
  renameBranch,
  setBranchEnabled,
  type AdditionalBranchError,
} from "@/modules/branches/service";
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

export async function switchBranchAction(formData: FormData) {
  const context = await requireUser();
  const branchId = String(formData.get("branchId") ?? "");
  const desde = String(formData.get("desde") ?? "");
  const activated = await activateBranchForUser(
    getDb(),
    context.userId,
    context.merchantId,
    branchId,
  );
  if (!activated) redirect(branchesPath(desde));
  redirect(destinationAfterSwitch(desde));
}

function retryNewBranch(input: {
  desde: string;
  name: string;
  error: AdditionalBranchError | "unavailable";
}) {
  const params = new URLSearchParams();
  const desde = sanitizeNextPath(input.desde);
  if (desde) params.set("desde", desde);
  params.set("error", input.error);
  const name = input.name.trim().slice(0, 80);
  if (name) params.set("nombre", name);
  redirect(`${ROUTES.newBranch}?${params.toString()}`);
}

export async function createBranchAction(formData: FormData) {
  const context = await requireUser();
  const name = String(formData.get("name") ?? "");
  const desde = String(formData.get("desde") ?? "");
  let failure: AdditionalBranchError | "unavailable" | null = null;
  try {
    const result = await insertAdditionalBranch(getDb(), {
      userId: context.userId,
      merchantId: context.merchantId,
      name,
    });
    if (!result.ok) failure = result.error;
  } catch (error) {
    console.error(
      JSON.stringify({
        event: "additional_branch_failed",
        code: error instanceof Error ? error.name : "unknown",
      }),
    );
    failure = "unavailable";
  }
  if (failure) retryNewBranch({ desde, name, error: failure });
  redirect(ROUTES.app);
}

export async function renameBranchAction(formData: FormData) {
  const context = await requireUser();
  return renameBranch(
    getDb(),
    context.merchantId,
    String(formData.get("branchId") ?? ""),
    String(formData.get("name") ?? ""),
  );
}

export async function setBranchEnabledAction(formData: FormData) {
  const context = await requireUser();
  return setBranchEnabled(getDb(), {
    userId: context.userId,
    merchantId: context.merchantId,
    branchId: String(formData.get("branchId") ?? ""),
    enabled: formData.get("enabled") === "true",
  });
}
