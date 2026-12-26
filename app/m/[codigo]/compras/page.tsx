import { Suspense } from "react";
import { AppShell } from "@/components/ui/app-shell";
import { Purchases } from "@/components/menu/purchases";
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
        <AppShell className="md:max-xl:portrait:max-w-[720px] md:max-xl:portrait:[&_main]:px-6 xl:max-w-[1328px] xl:[&_main]:px-6 xl:[&_main]:pt-4">
          <p className="py-6">Cargando compras…</p>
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
    <AppShell className="md:max-xl:portrait:max-w-[720px] md:max-xl:portrait:[&_main]:px-6 xl:max-w-[1328px] xl:[&_main]:px-6 xl:[&_main]:pt-4">
      <Purchases
        publicCode={codigo}
        branchId={query.sucursal}
        header={
          menu.kind === "open" || menu.kind === "choose"
            ? {
                merchantName: menu.merchantName,
                branches: menu.branches,
                branch: menu.kind === "open" ? menu.branch : null,
              }
            : null
        }
      />
    </AppShell>
  );
}
