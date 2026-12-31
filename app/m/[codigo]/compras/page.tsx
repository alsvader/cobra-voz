import { notFound, permanentRedirect } from "next/navigation";
import {
  resolvePublicMenuIdentity,
  menuQueryString,
} from "@/modules/menu/public-identity";
import { Suspense } from "react";
import { AppShell } from "@/components/ui/app-shell";
import { Purchases } from "@/components/menu/purchases";
import { PurchasesSkeletonContent } from "@/components/menu/loading-skeletons";
import { getDb } from "@/adapters/db/client";
import { getPublicMenu } from "@/modules/menu/service";

export const instant = false;

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ codigo: string }>;
  searchParams: Promise<{
    sucursal?: string;
    [key: string]: string | string[] | undefined;
  }>;
}) {
  const [{ codigo }, query] = await Promise.all([params, searchParams]);
  const identity = await resolvePublicMenuIdentity(getDb(), codigo);
  if (!identity) notFound();
  if (codigo !== identity.publicSlug)
    permanentRedirect(
      `/m/${identity.publicSlug}/compras${menuQueryString(query)}`,
    );
  return (
    <Suspense
      fallback={
        <AppShell frame="workspace" className="bg-[#f8f5ef] [&_main]:p-0">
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
  searchParams: Promise<{
    sucursal?: string;
    [key: string]: string | string[] | undefined;
  }>;
}) {
  const [{ codigo }, query] = await Promise.all([params, searchParams]);
  const identity = await resolvePublicMenuIdentity(getDb(), codigo);
  if (!identity) notFound();
  const menu = await getPublicMenu(
    getDb(),
    identity.publicCode,
    query.sucursal,
  );
  return (
    <AppShell frame="workspace" className="bg-[#f8f5ef] [&_main]:p-0">
      <Purchases
        publicCode={identity.publicCode}
        publicSlug={identity.publicSlug}
        branchId={menu.kind === "open" ? menu.branch.id : undefined}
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
