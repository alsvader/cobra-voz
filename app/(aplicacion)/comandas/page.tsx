import type { Metadata } from "next";
import { Suspense } from "react";
import { getDb } from "@/adapters/db/client";
import { Logo } from "@/components/brand/logo";
import { ContextSwitches } from "@/components/home/context-switches";
import { KitchenBoard } from "@/components/menu/kitchen-board";
import { AppBar, AppRail, AppSidebar } from "@/components/shell/app-nav";
import { AppShell } from "@/components/ui/app-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { getPublicConfig } from "@/lib/config/public-env";
import { ROUTES } from "@/lib/routes";
import { findActiveBranchForUser } from "@/modules/branches/service";
import { requireMerchantContext } from "@/modules/identity/guards";
import { getMerchantProfile } from "@/modules/merchant/service";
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
  const { merchantId, branchId, userId } = await requireMerchantContext();
  const db = getDb();
  const [kind, cards, profile, branch] = await Promise.all([
    kitchenCatalogKind(db, merchantId),
    listKitchen(db, merchantId, branchId),
    getMerchantProfile(db, merchantId),
    findActiveBranchForUser(db, userId, merchantId),
  ]);
  const title = catalogLabels(kind).board;
  const context = {
    merchantName: profile?.name ?? "Tu comercio",
    branchName: branch.name,
    desde: ROUTES.kitchen,
  };

  return (
    <AppShell
      frame="workspace"
      className="lg:[&_main]:pb-0"
      sideNav={
        <>
          <AppSidebar current="comandas" className="g01-desktop-sidebar" />
          <AppRail
            current="comandas"
            className="g01-tablet-rail lg:my-6 lg:w-24"
          />
        </>
      }
      bottomNav={<AppBar current="comandas" collapse />}
      workspaceHeader={
        <div className="px-4 pt-3 min-[360px]:px-5 md:flex md:items-center md:justify-between md:gap-6 md:px-6 md:pt-6 lg:pl-[8.25rem] lg:pt-11 xl:hidden">
          <div className="flex flex-col gap-2 rounded-lg border border-border bg-surface p-3 md:w-full md:flex-row md:items-center md:justify-between md:gap-6 md:border-0 md:bg-transparent md:p-0">
            <Logo className="h-10 shrink-0 md:h-11" />
            <ContextSwitches
              {...context}
              compact
              className="md:max-w-[35rem]"
            />
          </div>
        </div>
      }
    >
      <header className="mb-4 hidden items-center justify-between gap-6 xl:flex">
        <h1 className="text-3xl font-bold text-foreground">{title}</h1>
        <ContextSwitches {...context} compact className="max-w-[35rem]" />
      </header>
      <h1 className="mb-4 text-2xl font-bold xl:hidden">{title}</h1>
      <KitchenBoard
        key={`${merchantId}:${branchId}`}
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
