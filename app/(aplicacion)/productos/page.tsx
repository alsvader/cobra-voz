import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Package } from "lucide-react";
import { getDb } from "@/adapters/db/client";
import { AppBar, AppRail, AppSidebar } from "@/components/shell/app-nav";
import { AppShell } from "@/components/ui/app-shell";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { InventoryList } from "@/components/catalog/inventory-list";
import { ProductCatalog } from "@/components/catalog/product-catalog";
import { findActiveBranchForUser } from "@/modules/branches/service";
import { listBranchCatalog, listProducts } from "@/modules/catalog/service";
import { requireMerchantContext } from "@/modules/identity/guards";
import { ROUTES } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Productos",
  description: "Catálogo del negocio y oferta por sucursal.",
};

type Search = Promise<{ vista?: string }>;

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
  const inventory = query.vista === "inventario";
  const { merchantId, userId } = await requireMerchantContext();
  const db = getDb();
  const products = await listProducts(db, merchantId);
  const branch = inventory
    ? await findActiveBranchForUser(db, userId, merchantId)
    : null;
  const offers =
    branch == null ? [] : await listBranchCatalog(db, merchantId, branch.id);
  const photos = new Map(
    products.map((product) => [product.id, product.photoObjectKey]),
  );
  const current = inventory ? "inventario" : "productos";

  return (
    <AppShell
      frame="workspace"
      sideNav={
        <>
          <AppSidebar current={current} />
          <AppRail current={current} />
        </>
      }
      bottomNav={<AppBar current={current} collapse />}
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-foreground">
            {inventory ? "Inventario" : "Productos"}
          </h1>
          {inventory ? null : (
            <Link
              href={ROUTES.newProduct}
              className={buttonVariants({ variant: "primary", size: "md" })}
            >
              Agregar producto
            </Link>
          )}
        </div>
        {inventory && branch ? (
          <p className="text-sm text-ink-500">
            Existencias de {branch.name}. El ajuste se hace en la ficha.
          </p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          {inventory ? (
            <Link
              href={ROUTES.products}
              className={buttonVariants({ variant: "outline", size: "md" })}
            >
              Productos
            </Link>
          ) : (
            <Link
              href={ROUTES.inventory}
              className={buttonVariants({ variant: "outline", size: "md" })}
            >
              Inventario
            </Link>
          )}
          <Link
            href={ROUTES.categories}
            className={buttonVariants({ variant: "outline", size: "md" })}
          >
            Categorías
          </Link>
          <Link
            href={ROUTES.menuDesk}
            className={buttonVariants({ variant: "outline", size: "md" })}
          >
            Menú público
          </Link>
        </div>
        {inventory ? (
          offers.length === 0 || branch == null ? (
            <EmptyState
              icon={Package}
              title="Esta sucursal no tiene productos"
              description="Asigna productos desde el catálogo del negocio."
              action={
                <Link
                  href={ROUTES.products}
                  className={buttonVariants({ variant: "outline", size: "md" })}
                >
                  Ir a productos
                </Link>
              }
            />
          ) : (
            <InventoryList
              branchId={branch.id}
              rows={offers.map((offer) => ({
                productId: offer.productId,
                name: offer.name,
                photoObjectKey: photos.get(offer.productId) ?? null,
                trackStock: offer.trackStock,
                quantityOnHand: offer.quantityOnHand,
                soldOut: offer.availability === "sold_out",
              }))}
            />
          )
        ) : products.length === 0 ? (
          <EmptyState
            icon={Package}
            title="Aún no tienes productos"
            description="Regístralo una vez y elige en qué sucursales se vende."
          />
        ) : (
          <ProductCatalog products={products} />
        )}
      </div>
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
