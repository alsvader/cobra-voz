import { Suspense } from "react";
import { AppShell } from "@/components/ui/app-shell";
import { Purchases } from "@/components/menu/purchases";
import { PurchasesSkeletonContent } from "@/components/menu/loading-skeletons";
import { getDb } from "@/adapters/db/client";
import { getPublicMenu } from "@/modules/menu/service";

export default function Page({
  params,
  searchParams,
}: {
  params: Promise<{ codigo: string }>;
  searchParams: Promise<{ sucursal?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <AppShell className="md:max-lg:portrait:max-w-[720px] md:max-lg:portrait:[&_main]:px-6 min-[960px]:max-lg:landscape:max-w-[1008px] min-[960px]:max-lg:landscape:[&_main]:px-6 lg:max-w-[1328px] lg:[&_main]:px-6 lg:[&_main]:pt-4">
          <PurchasesSkeletonContent />
        </AppShell>
      }
    >
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}
async function Content({
  params,
  searchParams,
}: {
  params: Promise<{ codigo: string }>;
  searchParams: Promise<{ sucursal?: string }>;
}) {
  const [{ codigo }, query] = await Promise.all([params, searchParams]);
  const menu = await getPublicMenu(getDb(), codigo, query.sucursal);
  return (
    <AppShell frame="workspace" className="bg-[#f8f5ef] [&_main]:p-0">
      <Purchases
        publicCode={codigo}
        branchId={query.sucursal}
        header={
          menu.kind === "open" || menu.kind === "choose"
            ? {
                merchantName: menu.merchantName,
                logoUrl:
                  menu.kind === "open" && menu.hasLogo
                    ? `/api/m/${menu.publicCode}/marca/logo`
                    : undefined,
                branches: menu.branches,
                branch: menu.kind === "open" ? menu.branch : null,
              }
            : null
        }
      />
    </AppShell>
  );
}
