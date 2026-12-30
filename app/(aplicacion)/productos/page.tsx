import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Package, Plus } from "lucide-react";
import { getDb } from "@/adapters/db/client";
import { Logo } from "@/components/brand/logo";
import { ContextSwitches } from "@/components/home/context-switches";
import { AdminContextHeader } from "@/components/merchant/admin-context-header";
import { AppShell } from "@/components/ui/app-shell";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";
import {
  CatalogFrame,
  CatalogShortcuts,
} from "@/components/catalog/catalog-frame";
import { CatalogTabs } from "@/components/catalog/catalog-tabs";
import { ServerProductCatalog } from "@/components/catalog/server-product-catalog";
import { findActiveBranchForUser } from "@/modules/branches/service";
import {
  listCategories,
  listProductsForBranch,
} from "@/modules/catalog/service";
import { requireMerchantContext } from "@/modules/identity/guards";
import { getMerchantProfile } from "@/modules/merchant/service";
import { ROUTES } from "@/lib/routes";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Productos",
  description: "Catálogo del negocio y oferta por sucursal.",
};

type SearchValues = {
  vista?: string;
  q?: string;
  categoria?: string;
  existencias?: string;
};
type Search = Promise<SearchValues>;

export default function ProductosPage({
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
  const query = await searchParams;
  if (query.vista === "inventario") redirect(ROUTES.products);
  return <CatalogContent query={query} />;
}

const desde = ROUTES.products;

async function CatalogContent({ query }: { query: SearchValues }) {
  const stocks = [
    "sin_asignar",
    "sin_conteo",
    "manual",
    "agotado",
    "disponible",
  ];
  const filters = {
    query: typeof query.q === "string" ? query.q.slice(0, 80) : "",
    category:
      typeof query.categoria === "string" ? query.categoria.slice(0, 40) : null,
    stock:
      typeof query.existencias === "string" &&
      stocks.includes(query.existencias)
        ? query.existencias
        : "todos",
  };
  const { merchantId, userId } = await requireMerchantContext();
  const db = getDb();
  let products;
  let profile;
  let branch;
  let offers;
  let categories;
  try {
    branch = await findActiveBranchForUser(db, userId, merchantId);
    const [catalog, merchantProfile, categoryRows] = await Promise.all([
      listProductsForBranch(db, merchantId, branch.id, {
        ...filters,
        category: filters.category ?? undefined,
      }),
      getMerchantProfile(db, merchantId),
      listCategories(db, merchantId),
    ]);
    categories = categoryRows
      .filter((category) => category.productCount > 0)
      .map((category) => category.name);
    products = catalog.products;
    offers = catalog.offers;
    profile = merchantProfile;
  } catch {
    return <CatalogError />;
  }
  const context = {
    merchantName: profile?.name ?? "Tu comercio",
    branchName: branch.name,
    desde,
  };
  const empty = categories.length === 0;
  const addProduct = (className?: string) => (
    <Link
      href={ROUTES.newProduct}
      className={cn(
        buttonVariants({ variant: "primary", size: "md" }),
        "shrink-0 whitespace-nowrap",
        className,
      )}
    >
      <Plus aria-hidden="true" />
      Agregar producto
    </Link>
  );

  return (
    <CatalogFrame workspaceHeader={<AdminContextHeader {...context} />}>
      <div className="flex flex-col gap-4">
        <header className="flex flex-wrap items-center justify-between gap-3 xl:mb-4">
          <h1 className="text-2xl font-bold text-foreground xl:text-3xl">
            Productos
          </h1>
          <div className="hidden items-center gap-4 md:flex xl:gap-6">
            <ContextSwitches
              {...context}
              compact
              className="hidden max-w-[35rem] xl:flex"
            />
            {empty ? null : addProduct("xl:hidden")}
          </div>
        </header>
        <CatalogTabs current="productos" className="hidden md:block" />
        {empty ? (
          <>
            <EmptyState
              icon={Package}
              title="Aún no tienes productos"
              description="Regístralo una vez y elige en qué sucursales se vende."
              className="rounded-lg border border-border bg-surface"
              action={addProduct()}
            />
            <CatalogShortcuts current="productos" className="md:hidden" />
          </>
        ) : (
          <>
            {addProduct("w-full md:hidden")}
            <ServerProductCatalog
              products={products}
              initialFilters={filters}
              categoryOptions={categories}
              branchName={branch.name}
              offers={offers}
              shortcuts={<CatalogShortcuts current="productos" />}
              action={addProduct()}
            />
          </>
        )}
      </div>
    </CatalogFrame>
  );
}

function CatalogError({
  current = "productos",
}: {
  current?: "productos" | "inventario";
}) {
  const inventory = current === "inventario";
  return (
    <CatalogFrame
      current={current}
      workspaceHeader={
        <div className="px-4 pt-3 min-[360px]:px-5 md:px-6 md:pt-6 lg:pl-[8.25rem] lg:pt-11 xl:hidden">
          <div className="flex rounded-lg border border-border bg-surface p-3 md:border-0 md:bg-transparent md:p-0">
            <Logo className="h-10 shrink-0 md:h-11" />
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <h1 className="text-2xl font-bold text-foreground xl:text-3xl">
          {inventory ? "Inventario" : "Productos"}
        </h1>
        <Notice
          tone="error"
          label={
            inventory
              ? "No pudimos cargar el inventario"
              : "No pudimos cargar tus productos"
          }
          action={
            <Link
              href={inventory ? ROUTES.inventory : ROUTES.products}
              className={cn(
                buttonVariants({ variant: "outline", size: "md" }),
                "self-start",
              )}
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
      <div className="flex flex-col gap-4" aria-hidden="true">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-12 rounded-button" />
        <Skeleton className="h-12 rounded-md" />
        <Skeleton className="h-36 rounded-lg" />
        <Skeleton className="h-64 rounded-lg" />
      </div>
    </AppShell>
  );
}
