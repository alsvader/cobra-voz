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
import { ProductCatalog } from "@/components/catalog/product-catalog";
import { listProducts } from "@/modules/catalog/service";
import { requireMerchantContext } from "@/modules/identity/guards";
import { ROUTES } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Productos",
  description: "Catálogo del negocio y oferta por sucursal.",
};

export default function ProductosPage() {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <ListContent />
    </Suspense>
  );
}

async function ListContent() {
  const { merchantId } = await requireMerchantContext();
  const products = await listProducts(getDb(), merchantId);

  return (
    <AppShell
      frame="workspace"
      sideNav={
        <>
          <AppSidebar current="productos" />
          <AppRail current="productos" />
        </>
      }
      bottomNav={<AppBar current="productos" collapse />}
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-foreground">Productos</h1>
          <Link
            href={ROUTES.newProduct}
            className={buttonVariants({ variant: "primary", size: "md" })}
          >
            Agregar producto
          </Link>
        </div>
        <div className="flex flex-wrap gap-2">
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
        {products.length === 0 ? (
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
