import type { Metadata } from "next";
import { Suspense } from "react";
import { getDb } from "@/adapters/db/client";
import {
  createCategoryAction,
  renameCategoryAction,
} from "@/app/(aplicacion)/productos/categorias/actions";
import { CategoryDesk } from "@/components/catalog/category-desk";
import { AppShell } from "@/components/ui/app-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import {
  CATEGORY_TAKEN_MESSAGE,
  PRODUCT_CATEGORY_MESSAGE,
  listCategories,
} from "@/modules/catalog/service";
import { requireMerchantContext } from "@/modules/identity/guards";
import { ROUTES } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Categorías",
  description: "Catálogo de categorías del negocio.",
};

const CATEGORY_ERRORS: Record<string, string> = {
  invalid_category: PRODUCT_CATEGORY_MESSAGE,
  category_taken: CATEGORY_TAKEN_MESSAGE,
  not_found: "No encontramos esa categoría.",
  unavailable: "No pudimos guardar el cambio. Inténtalo de nuevo.",
};

type Search = Promise<{ error?: string; nombre?: string }>;

export default function CategoriasPage({
  searchParams,
}: {
  searchParams: Search;
}) {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <ListContent searchParams={searchParams} />
    </Suspense>
  );
}

async function ListContent({ searchParams }: { searchParams: Search }) {
  const params = await searchParams;
  const { merchantId } = await requireMerchantContext();
  const categories = await listCategories(getDb(), merchantId);
  const error = params.error ? (CATEGORY_ERRORS[params.error] ?? null) : null;

  return (
    <AppShell
      header={
        <PageHeader
          title="Categorías"
          backHref={ROUTES.products}
          backLabel="Volver a productos"
        />
      }
    >
      <CategoryDesk
        categories={categories}
        error={error}
        draftName={(params.nombre ?? "").slice(0, 40)}
        createAction={createCategoryAction}
        renameAction={renameCategoryAction}
      />
    </AppShell>
  );
}

function ListSkeleton() {
  return (
    <AppShell>
      <div className="flex flex-col gap-3 py-4" aria-hidden="true">
        <Skeleton className="h-16 rounded-lg" />
        <Skeleton className="h-14 rounded-button" />
      </div>
    </AppShell>
  );
}
