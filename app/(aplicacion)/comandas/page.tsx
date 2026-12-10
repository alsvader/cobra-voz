import type { Metadata } from "next";
import { Suspense } from "react";
import { getDb } from "@/adapters/db/client";
import { KitchenBoard } from "@/components/menu/kitchen-board";
import { AppNav } from "@/components/sales/app-nav";
import { AppShell } from "@/components/ui/app-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { getPublicConfig } from "@/lib/config/public-env";
import { ROUTES } from "@/lib/routes";
import { requireMerchantContext } from "@/modules/identity/guards";
import { catalogLabels } from "@/modules/menu/labels";
import { kitchenCatalogKind, listKitchen } from "@/modules/menu/kitchen";

export const metadata: Metadata = {
  title: "Comandas",
  description: "Pedidos pagados de la sucursal, hasta la entrega.",
};

export default function KitchenPage() {
  return (
    <Suspense fallback={<KitchenSkeleton />}>
      <KitchenContent />
    </Suspense>
  );
}

async function KitchenContent() {
  const { merchantId, branchId } = await requireMerchantContext();
  const db = getDb();
  const [kind, cards] = await Promise.all([
    kitchenCatalogKind(db, merchantId),
    listKitchen(db, merchantId, branchId),
  ]);
  const title = catalogLabels(kind).board;

  return (
    <AppShell
      header={
        <PageHeader
          title={title}
          backHref={ROUTES.app}
          backLabel="Volver a Inicio"
        />
      }
      bottomNav={<AppNav current="comandas" />}
    >
      <KitchenBoard
        kind={kind}
        cards={cards}
        appUrl={getPublicConfig().appUrl}
      />
    </AppShell>
  );
}

function KitchenSkeleton() {
  return (
    <AppShell
      header={
        <PageHeader
          title="Comandas"
          backHref={ROUTES.app}
          backLabel="Volver a Inicio"
        />
      }
      bottomNav={<AppNav current="comandas" />}
    >
      <div className="flex flex-col gap-3 py-4">
        <Skeleton className="h-28 rounded-lg" />
        <Skeleton className="h-28 rounded-lg" />
      </div>
    </AppShell>
  );
}
