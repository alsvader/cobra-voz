import type { Metadata } from "next";
import { Suspense } from "react";
import { getDb } from "@/adapters/db/client";
import { KitchenBoard } from "@/components/menu/kitchen-board";
import { AppBar, AppRail, AppSidebar } from "@/components/shell/app-nav";
import { AppShell } from "@/components/ui/app-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { getPublicConfig } from "@/lib/config/public-env";
import { requireMerchantContext } from "@/modules/identity/guards";
import { catalogLabels } from "@/modules/menu/labels";
import { kitchenCatalogKind, listKitchen } from "@/modules/menu/kitchen";

export const metadata: Metadata = {
  title: "Comandas",
  description:
    "Pedidos de la sucursal, desde su confirmación hasta la entrega.",
};

export default function KitchenPage({
  searchParams,
}: {
  searchParams: Promise<{ etapa?: string }>;
}) {
  return (
    <Suspense fallback={<KitchenSkeleton />}>
      <KitchenContent searchParams={searchParams} />
    </Suspense>
  );
}

async function KitchenContent({
  searchParams,
}: {
  searchParams: Promise<{ etapa?: string }>;
}) {
  const { etapa } = await searchParams;
  const { merchantId, branchId } = await requireMerchantContext();
  const db = getDb();
  const [kind, cards] = await Promise.all([
    kitchenCatalogKind(db, merchantId),
    listKitchen(db, merchantId, branchId),
  ]);
  const title = catalogLabels(kind).board;

  return (
    <AppShell
      frame="workspace"
      sideNav={
        <>
          <AppSidebar current="comandas" />
          <AppRail current="comandas" />
        </>
      }
      bottomNav={<AppBar current="comandas" collapse />}
    >
      <h1 className="mb-4 text-2xl font-bold">{title}</h1>
      <KitchenBoard
        initialTab={etapa === "pendiente" ? "pending" : "confirmed"}
        kind={kind}
        cards={cards}
        appUrl={getPublicConfig().appUrl}
      />
    </AppShell>
  );
}

function KitchenSkeleton() {
  return (
    <AppShell frame="workspace">
      <div className="flex flex-col gap-3 py-4">
        <Skeleton className="h-28 rounded-lg" />
        <Skeleton className="h-28 rounded-lg" />
      </div>
    </AppShell>
  );
}
