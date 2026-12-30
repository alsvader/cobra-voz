import type { Metadata } from "next";
import { Suspense } from "react";
import { getDb } from "@/adapters/db/client";
import { CatalogShell } from "@/components/catalog/catalog-shell";
import { CatalogFrame } from "@/components/catalog/catalog-frame";
import { CatalogTabs } from "@/components/catalog/catalog-tabs";
import { FestiveMenuSwitch } from "@/components/menu/festive-menu-switch";
import { MenuLinkQr } from "@/components/menu/menu-link-qr";
import { MenuBranchSelector } from "@/components/menu/menu-branch-selector";
import { MenuBusinessForm } from "@/components/menu/menu-business-form";
import { MenuBranchForm } from "@/components/menu/menu-branch-form";
import { AdminContextHeader } from "@/components/merchant/admin-context-header";
import { ContextSwitches } from "@/components/home/context-switches";
import { Skeleton } from "@/components/ui/skeleton";
import { getPublicConfig } from "@/lib/config/public-env";
import { menuPreviewPath, publicMenuPath, ROUTES } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { requireMerchantContext } from "@/modules/identity/guards";
import { findActiveBranchForUser } from "@/modules/branches/service";
import { catalogLabels } from "@/modules/menu/labels";
import { getMenuDesk } from "@/modules/menu/service";
import { saveBranchPublicationAction, saveMenuBusinessAction } from "./actions";

export const metadata: Metadata = {
  title: "Menú público",
  description: "Enlace, QR y sucursales que publican su oferta.",
};

type Search = Promise<{ sucursal?: string }>;

export default function MenuDeskPage({
  searchParams,
}: {
  searchParams: Search;
}) {
  return (
    <Suspense
      fallback={
        <CatalogShell title="Menú público" backHref={ROUTES.products}>
          <DeskSkeleton />
        </CatalogShell>
      }
    >
      <Desk searchParams={searchParams} />
    </Suspense>
  );
}

function DeskSkeleton() {
  return (
    <div className="flex flex-col gap-4 py-4">
      <Skeleton className="h-52 rounded-lg" />
      <Skeleton className="h-40 rounded-lg" />
    </div>
  );
}

async function Desk({ searchParams }: { searchParams: Search }) {
  const { merchantId, userId } = await requireMerchantContext();
  const query = await searchParams;
  const db = getDb();
  const [desk, active] = await Promise.all([
    getMenuDesk(db, merchantId),
    findActiveBranchForUser(db, userId, merchantId),
  ]);
  if (!desk) return null;
  const labels = catalogLabels(desk.catalogKind);
  const url = `${getPublicConfig().appUrl.replace(/\/$/, "")}${publicMenuPath(desk.publicCode)}`;
  const initialBranchId =
    desk.branches.find((branch) => branch.id === query.sucursal)?.id ??
    desk.branches.find((branch) => branch.id === active.id)?.id ??
    desk.branches[0]?.id ??
    "";

  return (
    <CatalogFrame
      current="menu"
      workspaceHeader={
        <AdminContextHeader
          merchantName={desk.merchantName}
          branchName={active.name}
          desde={ROUTES.menuDesk}
          backHref={ROUTES.products}
          backLabel="Volver a productos"
        />
      }
    >
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 xl:mb-4">
        <h1 className="text-2xl font-bold text-foreground xl:text-3xl">
          Menú público
        </h1>
        <ContextSwitches
          merchantName={desk.merchantName}
          branchName={active.name}
          desde={ROUTES.menuDesk}
          compact
          className="hidden max-w-[35rem] xl:flex"
        />
      </header>
      <CatalogTabs current="menu" className="mt-4 hidden shrink-0 md:block" />
      <div className="flex w-full flex-col gap-6 py-4 md:gap-8">
        <div className="grid gap-6 md:gap-8 lg:grid-cols-2 lg:items-start xl:items-stretch">
          <section className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4 md:p-6">
            <h2 className="text-xl font-bold">Enlace del negocio</h2>
            <p className="text-base text-muted-foreground">
              Comparte tu menú para que tus clientes lo consulten.
            </p>
            <MenuLinkQr url={url} />
          </section>

          <MenuBusinessForm
            action={saveMenuBusinessAction}
            values={{
              whatsappPhone: desk.whatsappPhone,
              catalogKind: desk.catalogKind,
              suggestedDepositPercent: desk.suggestedDepositPercent,
              deliveryFeeCents: desk.deliveryFeeCents,
            }}
          />
        </div>

        <FestiveMenuSwitch initialEnabled={desk.festiveEnabled} />

        <MenuBranchSelector
          key={initialBranchId}
          initialBranchId={initialBranchId}
          branches={desk.branches.map((branch) => ({
            id: branch.id,
            name: branch.name,
            content: (
              <MenuBranchForm
                action={saveBranchPublicationAction}
                branch={branch}
                labels={labels}
                previewHref={menuPreviewPath(branch.id)}
                header={
                  <div className="flex flex-wrap items-center gap-3">
                    <h3 className="text-lg font-bold">
                      {branch.name}
                      {branch.disabled ? " · deshabilitada" : ""}
                    </h3>
                    <p
                      className={cn(
                        "w-fit rounded-full px-3 py-1 text-sm font-bold",
                        branch.disabled || !branch.published
                          ? "bg-muted text-muted-foreground"
                          : branch.ordersPaused
                            ? "bg-status-warning-soft text-status-warning"
                            : "bg-status-success-soft text-status-success",
                      )}
                    >
                      {branch.disabled
                        ? "Sin publicar"
                        : branch.published
                          ? branch.ordersPaused
                            ? "Pausado"
                            : "Publicado"
                          : "Sin publicar"}
                    </p>
                  </div>
                }
              />
            ),
          }))}
        />
      </div>
    </CatalogFrame>
  );
}
