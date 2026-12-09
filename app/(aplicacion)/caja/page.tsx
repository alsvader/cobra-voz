import type { Metadata } from "next";
import { Suspense } from "react";
import { getDb } from "@/adapters/db/client";
import { RegisterCart } from "@/components/register/register-cart";
import { AppShell } from "@/components/ui/app-shell";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { Package } from "lucide-react";
import { findActiveBranchForUser } from "@/modules/branches/service";
import { listBranchCatalog } from "@/modules/catalog/service";
import { requireMerchantContext } from "@/modules/identity/guards";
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
      header={
        <PageHeader
          title="Cobrar productos"
          backHref={ROUTES.app}
          backLabel="Volver a Inicio"
        />
      }
    >
      {offers.length === 0 ? (
        <EmptyState
          icon={Package}
          title="Esta sucursal no tiene productos"
          description="Asigna productos desde el catálogo del negocio."
        />
      ) : (
        <RegisterCart
          branchId={branch.id}
          branchName={branch.name}
          offers={offers}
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
