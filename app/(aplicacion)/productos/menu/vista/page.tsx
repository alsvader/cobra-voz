import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { isMockPeyAllowed } from "@/adapters/pey";
import { getDb } from "@/adapters/db/client";
import { CatalogShell } from "@/components/catalog/catalog-shell";
import { PublicMenu } from "@/components/menu/public-menu";
import { AdminContextHeader } from "@/components/merchant/admin-context-header";
import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/lib/routes";
import { requireMerchantContext } from "@/modules/identity/guards";
import { findActiveBranchForUser } from "@/modules/branches/service";
import { catalogLabels } from "@/modules/menu/labels";
import { getMenuDesk, previewBranchOffers } from "@/modules/menu/service";

export const metadata: Metadata = {
  title: "Vista previa del menú",
};

type Search = Promise<{ sucursal?: string }>;

export default function MenuPreviewPage({
  searchParams,
}: {
  searchParams: Search;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col gap-3 py-4">
          <Skeleton className="h-16 rounded-lg" />
          <Skeleton className="h-24 rounded-lg" />
        </div>
      }
    >
      <Preview searchParams={searchParams} />
    </Suspense>
  );
}

async function Preview({ searchParams }: { searchParams: Search }) {
  const { merchantId, userId } = await requireMerchantContext();
  const query = await searchParams;
  const branchId = query.sucursal ?? "";
  const [desk, preview, active] = await Promise.all([
    getMenuDesk(getDb(), merchantId),
    previewBranchOffers(getDb(), merchantId, branchId),
    findActiveBranchForUser(getDb(), userId, merchantId),
  ]);
  if (!desk || !preview) notFound();
  const labels = catalogLabels(desk.catalogKind);

  return (
    <CatalogShell
      edgeToEdge
      current="menu"
      title="Vista previa"
      backHref={`${ROUTES.menuDesk}?sucursal=${encodeURIComponent(branchId)}`}
      backLabel="Volver al menú público"
      mobileHeader={
        <AdminContextHeader
          merchantName={desk.merchantName}
          branchName={active.name}
          desde={`${ROUTES.menuDesk}/vista?sucursal=${encodeURIComponent(branchId)}`}
          backHref={`${ROUTES.menuDesk}?sucursal=${encodeURIComponent(branchId)}`}
          backLabel="Volver al menú público"
        />
      }
    >
      <PublicMenu
        key={preview.branch.id}
        edgeToEdge
        publicCode={desk.publicCode}
        merchantName={desk.merchantName}
        festiveEnabled={desk.festiveEnabled}
        logoUrl={desk.hasLogo ? "/api/configuracion/marca/logo" : undefined}
        bannerUrl={
          desk.hasBanner ? "/api/configuracion/marca/banner" : undefined
        }
        title={labels.noun}
        branches={desk.branches.filter(
          (branch) => branch.published || branch.id === preview.branch.id,
        )}
        branch={preview.branch}
        offers={preview.offers}
        suggestedDepositPercent={desk.suggestedDepositPercent}
        deliveryFeeCents={desk.deliveryFeeCents}
        pilotFixedCent={
          !isMockPeyAllowed({
            NEXT_PUBLIC_APP_ENV: process.env.NEXT_PUBLIC_APP_ENV,
            VERCEL_ENV: process.env.VERCEL_ENV,
          })
        }
        preview
      />
    </CatalogShell>
  );
}
