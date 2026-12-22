import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getDb } from "@/adapters/db/client";
import {
  createCategoryAction,
  renameCategoryAction,
} from "@/app/(aplicacion)/productos/categorias/actions";
import { ContextSwitches } from "@/components/home/context-switches";
import { AdminContextHeader } from "@/components/merchant/admin-context-header";
import { CatalogFrame } from "@/components/catalog/catalog-frame";
import { CatalogTabs } from "@/components/catalog/catalog-tabs";
import { CategoryDesk } from "@/components/catalog/category-desk";
import { AppShell } from "@/components/ui/app-shell";
import { buttonVariants } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";
import { findActiveBranchForUser } from "@/modules/branches/service";
import {
  CATEGORY_TAKEN_MESSAGE,
  PRODUCT_CATEGORY_MESSAGE,
  listCategories,
} from "@/modules/catalog/service";
import { requireMerchantContext } from "@/modules/identity/guards";
import { getMerchantProfile } from "@/modules/merchant/service";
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
  const { merchantId, userId } = await requireMerchantContext();
  const db = getDb();
  let categories;
  let profile;
  let branch;
  try {
    [categories, profile, branch] = await Promise.all([
      listCategories(db, merchantId),
      getMerchantProfile(db, merchantId),
      findActiveBranchForUser(db, userId, merchantId),
    ]);
  } catch {
    return <CategoriesError />;
  }
  const error = params.error ? (CATEGORY_ERRORS[params.error] ?? null) : null;
  const context = {
    merchantName: profile?.name ?? "Tu comercio",
    branchName: branch.name,
    desde: ROUTES.categories,
  };

  return (
    <CatalogFrame
      current="categorias"
      workspaceHeader={
        <AdminContextHeader
          {...context}
          backHref={ROUTES.products}
          backLabel="Volver a productos"
        />
      }
    >
      <div className="flex flex-col gap-4">
        <header className="flex flex-wrap items-center justify-between gap-3 xl:mb-4">
          <h1 className="text-2xl font-bold text-foreground xl:text-3xl">
            Categorías
          </h1>
          <ContextSwitches
            {...context}
            compact
            className="hidden max-w-[35rem] xl:flex"
          />
        </header>
        <CatalogTabs current="categorias" className="hidden md:block" />
        <CategoryDesk
          categories={categories}
          error={error}
          draftName={(params.nombre ?? "").slice(0, 40)}
          createAction={createCategoryAction}
          renameAction={renameCategoryAction}
        />
      </div>
    </CatalogFrame>
  );
}

function CategoriesError() {
  return (
    <CatalogFrame current="categorias">
      <div className="flex flex-col gap-4">
        <h1 className="text-2xl font-bold text-foreground xl:text-3xl">
          Categorías
        </h1>
        <Notice
          tone="error"
          label="No pudimos cargar las categorías"
          action={
            <Link
              href={ROUTES.categories}
              className={buttonVariants({ variant: "outline", size: "md" })}
            >
              Reintentar
            </Link>
          }
        >
          Revisa tu conexión e inténtalo de nuevo.
        </Notice>
      </div>
    </CatalogFrame>
  );
}

function ListSkeleton() {
  return (
    <AppShell frame="workspace">
      <div className="flex flex-col gap-3 py-4" aria-hidden="true">
        <Skeleton className="h-16 rounded-lg" />
        <Skeleton className="h-14 rounded-button" />
      </div>
    </AppShell>
  );
}
