import type { Metadata } from "next";
import { Suspense } from "react";
import { NewMerchantForm } from "@/components/merchant/new-merchant-form";
import { AppShell } from "@/components/ui/app-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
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
    <Suspense fallback={<FormSkeleton />}>
      <FormContent searchParams={searchParams} />
    </Suspense>
  );
}

async function FormContent({ searchParams }: { searchParams: Search }) {
  const params = await searchParams;
  await requireMerchantContext();

  return (
    <AppShell
      header={
        <PageHeader
          title="Agregar negocio"
          backHref={businessesPath(params.desde)}
          backLabel="Volver a tus negocios"
        />
      }
    >
      <div className="py-4">
        <NewMerchantForm
          defaultName={(params.nombre ?? "").slice(0, 80)}
          error={CREATE_ERRORS[params.error ?? ""] ?? null}
          desde={params.desde ?? ""}
        />
      </div>
    </AppShell>
  );
}

function FormSkeleton() {
  return (
    <AppShell>
      <div className="flex flex-col gap-5 py-4" aria-hidden="true">
        <Skeleton className="h-14 rounded-md" />
        <Skeleton className="h-14 rounded-button" />
      </div>
    </AppShell>
  );
}
