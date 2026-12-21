import type { Metadata } from "next";
import { Suspense } from "react";
import { getDb } from "@/adapters/db/client";
import {
  FocusedFormFrame,
  FocusedFormSkeleton,
} from "@/components/merchant/focused-form-frame";
import { branchErrorMessage } from "@/components/merchant/branch-form-messages";
import { NewBranchForm } from "@/components/merchant/new-branch-form";
import { findActiveBranchForUser } from "@/modules/branches/service";
import { requireMerchantContext } from "@/modules/identity/guards";
import { getMerchantProfile } from "@/modules/merchant/service";
import { branchesPath } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Agregar sucursal",
  description: "Crea otra sucursal de este negocio.",
};

type Search = Promise<{ desde?: string; error?: string; nombre?: string }>;

export default function NuevaSucursalPage({
  searchParams,
}: {
  searchParams: Search;
}) {
  return (
    <Suspense
      fallback={<FocusedFormSkeleton current="sucursales" withContextCard />}
    >
      <FormContent searchParams={searchParams} />
    </Suspense>
  );
}

async function FormContent({ searchParams }: { searchParams: Search }) {
  const params = await searchParams;
  const desde = params.desde ?? "";
  const { userId, merchantId } = await requireMerchantContext();
  const db = getDb();
  const [profile, activeBranch] = await Promise.all([
    getMerchantProfile(db, merchantId),
    findActiveBranchForUser(db, userId, merchantId),
  ]);
  const merchantName = profile?.name ?? "Tu comercio";
  const context = {
    merchantName,
    branchName: activeBranch.name,
    desde,
  };

  return (
    <FocusedFormFrame
      current="sucursales"
      context={context}
      title="Agregar sucursal"
      backHref={branchesPath(desde)}
      backLabel="Volver a sucursales"
    >
      <NewBranchForm
        defaultName={(params.nombre ?? "").slice(0, 80)}
        error={branchErrorMessage(params.error)}
        desde={desde}
        merchantName={merchantName}
      />
    </FocusedFormFrame>
  );
}
