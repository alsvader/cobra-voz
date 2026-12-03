import type { Metadata } from "next";
import { Suspense } from "react";
import {
  NewBranchForm,
  branchErrorMessage,
} from "@/components/merchant/new-branch-form";
import { AppShell } from "@/components/ui/app-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { requireMerchantContext } from "@/modules/identity/guards";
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
          title="Agregar sucursal"
          backHref={branchesPath(params.desde)}
          backLabel="Volver a sucursales"
        />
      }
    >
      <div className="py-4">
        <NewBranchForm
          defaultName={(params.nombre ?? "").slice(0, 80)}
          error={branchErrorMessage(params.error)}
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
