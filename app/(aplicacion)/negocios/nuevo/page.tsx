import type { Metadata } from "next";
import { Suspense } from "react";
import {
  FocusedFormFrame,
  FocusedFormSkeleton,
} from "@/components/merchant/focused-form-frame";
import { NewMerchantForm } from "@/components/merchant/new-merchant-form";
import { requireMerchantContext } from "@/modules/identity/guards";
import { businessesPath } from "@/lib/routes";
import {
  MERCHANT_NAME_MESSAGE,
  MERCHANT_NAME_TAKEN_MESSAGE,
} from "@/modules/merchant/name";

export const metadata: Metadata = {
  title: "Agregar negocio",
  description: "Crea otro negocio con esta misma cuenta.",
};

type Search = Promise<{ desde?: string; error?: string; nombre?: string }>;

const CREATE_ERRORS: Record<string, string> = {
  invalid_name: MERCHANT_NAME_MESSAGE,
  name_taken: MERCHANT_NAME_TAKEN_MESSAGE,
  account_not_configured:
    "CobraVoz todavía no tiene una cuenta receptora configurada.",
  unavailable: "No pudimos crear el negocio. Inténtalo de nuevo.",
};

export default function NuevoNegocioPage({
  searchParams,
}: {
  searchParams: Search;
}) {
  return (
    <Suspense fallback={<FocusedFormSkeleton />}>
      <FormContent searchParams={searchParams} />
    </Suspense>
  );
}

async function FormContent({ searchParams }: { searchParams: Search }) {
  const params = await searchParams;
  await requireMerchantContext();

  return (
    <FocusedFormFrame
      title="Agregar negocio"
      backHref={businessesPath(params.desde)}
      backLabel="Volver a tus negocios"
    >
      <NewMerchantForm
        defaultName={(params.nombre ?? "").slice(0, 80)}
        error={CREATE_ERRORS[params.error ?? ""] ?? null}
        desde={params.desde ?? ""}
      />
    </FocusedFormFrame>
  );
}
