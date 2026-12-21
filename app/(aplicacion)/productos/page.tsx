import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import {
  ChevronRight,
  Package,
  Plus,
  Tags,
  UtensilsCrossed,
} from "lucide-react";
import { getDb } from "@/adapters/db/client";
import { Logo } from "@/components/brand/logo";
import { ContextSwitches } from "@/components/home/context-switches";
import { AdminContextHeader } from "@/components/merchant/admin-context-header";
import { AppBar, AppRail, AppSidebar } from "@/components/shell/app-nav";
import { AppShell } from "@/components/ui/app-shell";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";
import { InventoryList } from "@/components/catalog/inventory-list";
import {
  CatalogTabs,
  type CatalogSection,
} from "@/components/catalog/catalog-tabs";
import { ProductCatalog } from "@/components/catalog/product-catalog";
import { findActiveBranchForUser } from "@/modules/branches/service";
import { listBranchCatalog, listProducts } from "@/modules/catalog/service";
import { requireMerchantContext } from "@/modules/identity/guards";
import { getMerchantProfile } from "@/modules/merchant/service";
import { ROUTES } from "@/lib/routes";
import { cn } from "@/lib/utils";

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
  if (query.vista === "inventario") return <InventoryContent />;
  return <CatalogContent />;
}

const desde = ROUTES.products;

async function CatalogContent() {
  const { merchantId, userId } = await requireMerchantContext();
  const db = getDb();
  let products;
  let profile;
  let branch;
  try {
    [products, profile, branch] = await Promise.all([
      listProducts(db, merchantId),
      getMerchantProfile(db, merchantId),
      findActiveBranchForUser(db, userId, merchantId),
    ]);
  } catch {
    return <CatalogError />;
  }
  const context = {
    merchantName: profile?.name ?? "Tu comercio",
    branchName: branch.name,
    desde,
  };
  const empty = products.length === 0;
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
            <ProductCatalog
              products={products}
              shortcuts={<CatalogShortcuts current="productos" />}
              action={addProduct()}
            />
          </>
        )}
      </div>
    </CatalogFrame>
  );
}

const shortcuts = [
  { id: "productos", label: "Productos", href: ROUTES.products, icon: Package },
  {
    id: "categorias",
    label: "Categorías",
    href: ROUTES.categories,
    icon: Tags,
  },
  {
    id: "inventario",
    label: "Inventario",
    href: ROUTES.inventory,
    icon: Package,
  },
  {
    id: "menu",
    label: "Menú público",
    href: ROUTES.menuDesk,
    icon: UtensilsCrossed,
  },
] as const;

/** Accesos de Gestión en mobile; omite la sección en la que ya estás. */
function CatalogShortcuts({
  current,
  className,
}: {
  current: CatalogSection;
  className?: string;
}) {
  return (
    <nav aria-label="Gestión de productos" className={className}>
      <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface">
        {shortcuts
          .filter(({ id }) => id !== current)
          .map(({ label, href, icon: Icon }) => (
            <li key={href}>
              <Link
                href={href}
                className="flex min-h-12 items-center gap-3 px-4 py-2 text-base font-bold text-foreground transition-colors duration-150 hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus"
              >
                <Icon aria-hidden="true" className="size-5 shrink-0" />
                <span className="flex-1">{label}</span>
                <ChevronRight aria-hidden="true" className="size-5 shrink-0" />
              </Link>
            </li>
          ))}
      </ul>
    </nav>
  );
}

function CatalogFrame({
  current = "productos",
  workspaceHeader,
  children,
}: {
  current?: "productos" | "inventario";
  workspaceHeader?: ReactNode;
  children: ReactNode;
}) {
  return (
    <AppShell
      frame="workspace"
      sideNav={
        <>
          <AppSidebar current={current} className="g01-desktop-sidebar" />
          <AppRail
            current={current}
            className="g01-tablet-rail lg:my-6 lg:w-24"
          />
        </>
      }
      bottomNav={<AppBar current={current} collapse />}
      workspaceHeader={workspaceHeader}
    >
      {children}
    </AppShell>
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

/** Existencias de la sucursal activa dentro de Productos (S16), sin ruta nueva. */
async function InventoryContent() {
  const { merchantId, userId } = await requireMerchantContext();
  const db = getDb();
  let products;
  let profile;
  let branch;
  let offers;
  try {
    [products, profile, branch] = await Promise.all([
      listProducts(db, merchantId),
      getMerchantProfile(db, merchantId),
      findActiveBranchForUser(db, userId, merchantId),
    ]);
    offers = await listBranchCatalog(db, merchantId, branch.id);
  } catch {
    return <CatalogError current="inventario" />;
  }
  const photos = new Map(
    products.map((product) => [product.id, product.photoObjectKey]),
  );
  const context = {
    merchantName: profile?.name ?? "Tu comercio",
    branchName: branch.name,
    desde: ROUTES.inventory,
  };

  return (
    <CatalogFrame
      current="inventario"
      workspaceHeader={<AdminContextHeader {...context} />}
    >
      <div className="flex flex-col gap-4">
        <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 xl:mb-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-bold text-foreground xl:text-3xl">
              Inventario
            </h1>
            <p className="text-sm text-ink-500">
              Existencias de la sucursal {branch.name}. El ajuste se hace en la
              ficha de cada producto.
            </p>
          </div>
          <ContextSwitches
            {...context}
            compact
            className="hidden max-w-[35rem] xl:flex"
          />
        </header>
        <CatalogTabs current="inventario" className="hidden md:block" />
        {offers.length === 0 ? (
          <>
            <EmptyState
              icon={Package}
              title="Esta sucursal no tiene productos"
              description="Asígnalos desde la ficha de cada producto del catálogo."
              className="rounded-lg border border-border bg-surface"
              action={
                <Link
                  href={ROUTES.products}
                  className={buttonVariants({ variant: "outline", size: "md" })}
                >
                  Ir a productos
                </Link>
              }
            />
            <CatalogShortcuts current="inventario" className="md:hidden" />
          </>
        ) : (
          <InventoryList
            branchId={branch.id}
            shortcuts={<CatalogShortcuts current="inventario" />}
            rows={offers.map((offer) => ({
              productId: offer.productId,
              name: offer.name,
              category: offer.category,
              photoObjectKey: photos.get(offer.productId) ?? null,
              trackStock: offer.trackStock,
              quantityOnHand: offer.quantityOnHand,
              soldOut: offer.availability === "sold_out",
            }))}
          />
        )}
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
