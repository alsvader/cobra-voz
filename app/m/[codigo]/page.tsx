import { Suspense } from "react";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import {
  resolvePublicMenuIdentity,
  menuQueryString,
} from "@/modules/menu/public-identity";
import { AppShell } from "@/components/ui/app-shell";
import { Notice } from "@/components/ui/notice";
import { MenuPageSkeletonContent } from "@/components/menu/loading-skeletons";
import { PublicMenu } from "@/components/menu/public-menu";
import { isMockPeyAllowed } from "@/adapters/pey";
import { getDb } from "@/adapters/db/client";
import { catalogLabels } from "@/modules/menu/labels";
import { getPublicMenu } from "@/modules/menu/service";
import { publicMenuPath } from "@/lib/routes";
import { getPublicMenuShareData } from "@/modules/menu/share";
import { menuShareMetadata } from "@/modules/menu/share-metadata";

type Search = Promise<{
  sucursal?: string;
  vista?: string;
  [key: string]: string | string[] | undefined;
}>;
type Params = Promise<{ codigo: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { codigo } = await params;
  const identity = await resolvePublicMenuIdentity(getDb(), codigo);
  return menuShareMetadata(
    identity?.publicSlug ?? codigo,
    await getPublicMenuShareData(getDb(), identity?.publicCode ?? codigo),
    identity?.publicCode,
  );
}

export const instant = false;

export default async function PublicMenuPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Search;
}) {
  const [{ codigo }, query] = await Promise.all([params, searchParams]);
  const identity = await resolvePublicMenuIdentity(getDb(), codigo);
  if (!identity) notFound();
  if (codigo !== identity.publicSlug)
    permanentRedirect(`/m/${identity.publicSlug}${menuQueryString(query)}`);
  return (
    <Suspense fallback={null}>
      <MenuBoundary params={params} searchParams={Promise.resolve(query)} />
    </Suspense>
  );
}

async function MenuBoundary({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Search;
}) {
  const query = await searchParams;
  const initialReviewing = query.vista === "pedido";
  return (
    <Suspense fallback={<MenuSkeleton initialReviewing={initialReviewing} />}>
      <MenuContent params={params} query={query} />
    </Suspense>
  );
}

function MenuSkeleton({ initialReviewing }: { initialReviewing: boolean }) {
  return (
    <AppShell frame="workspace" className="bg-[#f8f5ef] [&_main]:p-0">
      <MenuPageSkeletonContent initialReviewing={initialReviewing} />
    </AppShell>
  );
}

async function MenuContent({
  params,
  query,
}: {
  params: Params;
  query: Awaited<Search>;
}) {
  const { codigo } = await params;
  const identity = await resolvePublicMenuIdentity(getDb(), codigo);
  if (!identity) notFound();
  const menu = await getPublicMenu(
    getDb(),
    identity.publicCode,
    query.sucursal,
  );
  if (menu.kind === "missing") notFound();

  if (menu.kind === "unavailable") {
    return (
      <AppShell>
        <div className="flex flex-1 flex-col justify-center py-10">
          <Notice tone="info" label="Menú no disponible">
            {menu.merchantName} no tiene sucursales con menú publicado. Vuelve
            más tarde.
          </Notice>
        </div>
      </AppShell>
    );
  }

  const labels = catalogLabels(menu.catalogKind);
  if (menu.kind === "choose") {
    return (
      <AppShell>
        <div className="flex flex-col gap-4 py-6">
          <header className="flex flex-col gap-1">
            <p className="text-sm text-muted-foreground">{menu.merchantName}</p>
            <h1 className="text-2xl font-bold">Elige sucursal</h1>
          </header>
          <ul className="flex flex-col gap-3">
            {menu.branches.map((branch) => (
              <li key={branch.id}>
                <Link
                  href={`${publicMenuPath(identity.publicSlug, branch.id)}${query.vista === "pedido" ? "&vista=pedido" : ""}`}
                  className="flex flex-col gap-1 rounded-lg border border-border bg-surface px-4 py-3"
                >
                  <span className="font-semibold">{branch.name}</span>
                  {branch.address ? (
                    <span className="text-sm text-muted-foreground">
                      {branch.address}
                    </span>
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell frame="workspace" className="bg-[#f8f5ef] [&_main]:p-0">
      <PublicMenu
        edgeToEdge
        publicCode={menu.publicCode}
        publicSlug={identity.publicSlug}
        merchantName={menu.merchantName}
        festiveEnabled={menu.festiveEnabled}
        logoUrl={
          menu.hasLogo ? `/api/m/${menu.publicCode}/marca/logo` : undefined
        }
        bannerUrl={
          menu.hasBanner ? `/api/m/${menu.publicCode}/marca/banner` : undefined
        }
        title={labels.noun}
        branches={menu.branches}
        branch={menu.branch}
        offers={menu.offers}
        suggestedDepositPercent={menu.suggestedDepositPercent}
        deliveryFeeCents={menu.deliveryFeeCents}
        initialReviewing={query.vista === "pedido"}
        pilotFixedCent={
          !isMockPeyAllowed({
            NEXT_PUBLIC_APP_ENV: process.env.NEXT_PUBLIC_APP_ENV,
            VERCEL_ENV: process.env.VERCEL_ENV,
          })
        }
      />
    </AppShell>
  );
}
