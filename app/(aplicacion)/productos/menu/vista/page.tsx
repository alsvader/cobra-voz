import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDb } from "@/adapters/db/client";
import { PublicMenu } from "@/components/menu/public-menu";
import { AppShell } from "@/components/ui/app-shell";
import { PageHeader } from "@/components/ui/page-header";
import { ROUTES } from "@/lib/routes";
import { requireMerchantContext } from "@/modules/identity/guards";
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
    <AppShell
      header={
        <PageHeader
          title="Vista previa"
          backHref={ROUTES.menuDesk}
          backLabel="Volver a publicar"
        />
      }
    >
      <Preview searchParams={searchParams} />
    </AppShell>
  );
}

async function Preview({ searchParams }: { searchParams: Search }) {
  const { merchantId } = await requireMerchantContext();
  const query = await searchParams;
  const branchId = query.sucursal ?? "";
  const [desk, preview] = await Promise.all([
    getMenuDesk(getDb(), merchantId),
    previewBranchOffers(getDb(), merchantId, branchId),
  ]);
  if (!desk || !preview) notFound();
  const labels = catalogLabels(desk.catalogKind);

  return (
    <PublicMenu
      publicCode={desk.publicCode}
      merchantName={desk.merchantName}
      title={labels.noun}
      branches={[preview.branch]}
      branch={preview.branch}
      offers={preview.offers}
      preview
    />
  );
}
