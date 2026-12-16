import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getDb } from "@/adapters/db/client";
import { isMockPeyAllowed } from "@/adapters/pey";
import { RegisterCart } from "@/components/register/register-cart";
import { AppBar, AppRail, AppSidebar } from "@/components/shell/app-nav";
import { AppShell } from "@/components/ui/app-shell";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Package } from "lucide-react";
import { findActiveBranchForUser } from "@/modules/branches/service";
import { listBranchCatalog } from "@/modules/catalog/service";
import { requireMerchantContext } from "@/modules/identity/guards";
import { buttonVariants } from "@/components/ui/button";
import { ROUTES } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Cobrar productos",
  description: "Arma la venta de la sucursal activa y cobra con CoDi.",
};

export default function CajaPage() {
  return (
    <Suspense fallback={<CartSkeleton />}>
      <CartContent />
    </Suspense>
  );
}

async function CartContent() {
  const { merchantId, userId } = await requireMerchantContext();
  const db = getDb();
  const branch = await findActiveBranchForUser(db, userId, merchantId);
  const offers = await listBranchCatalog(db, merchantId, branch.id);

  return (
    <AppShell
      frame="workspace"
      sideNav={
        <>
          <AppSidebar current="caja" />
          <AppRail current="caja" />
        </>
      }
      bottomNav={<AppBar current="caja" collapse />}
    >
      <h1 className="mb-4 text-2xl font-bold">Caja</h1>
      {offers.length === 0 ? (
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
        <RegisterCart
          branchId={branch.id}
          branchName={branch.name}
          offers={offers}
          pilotFixedCent={
            !isMockPeyAllowed({
              NEXT_PUBLIC_APP_ENV: process.env.NEXT_PUBLIC_APP_ENV,
              VERCEL_ENV: process.env.VERCEL_ENV,
            })
          }
        />
      )}
    </AppShell>
  );
}

function CartSkeleton() {
  return (
    <AppShell>
      <div className="flex flex-col gap-3 py-4" aria-hidden="true">
        <Skeleton className="h-16 rounded-lg" />
        <Skeleton className="h-14 rounded-button" />
      </div>
    </AppShell>
  );
}
