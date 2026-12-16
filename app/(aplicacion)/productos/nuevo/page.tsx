import type { Metadata } from "next";
import { Suspense } from "react";
import { getDb } from "@/adapters/db/client";
import { createProductAction } from "@/app/(aplicacion)/productos/actions";
import { catalogErrorMessage } from "@/components/catalog/messages";
import { CatalogShell } from "@/components/catalog/catalog-shell";
import { ProductForm } from "@/components/catalog/product-form";
import { AppShell } from "@/components/ui/app-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { listCategories } from "@/modules/catalog/service";
import { requireMerchantContext } from "@/modules/identity/guards";
import { ROUTES } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Agregar producto",
  description: "Registra un producto del negocio.",
};

type Search = Promise<{ error?: string; nombre?: string }>;

export default function NuevoProductoPage({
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
  const { merchantId } = await requireMerchantContext();
  const categories = await listCategories(getDb(), merchantId);

  return (
    <CatalogShell title="Agregar producto" backHref={ROUTES.products}>
      <div className="mx-auto w-full max-w-[32rem] py-4">
        <ProductForm
          action={createProductAction}
          error={catalogErrorMessage(params.error)}
          submitLabel="Crear producto"
          categories={categories.map((category) => category.name)}
          defaults={{
            name: (params.nombre ?? "").slice(0, 80),
            category: "",
            description: "",
            price: "",
            kind: "item",
          }}
        />
      </div>
    </CatalogShell>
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
