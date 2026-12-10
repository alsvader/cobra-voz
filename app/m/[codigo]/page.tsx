import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/ui/app-shell";
import { Notice } from "@/components/ui/notice";
import { PublicMenu } from "@/components/menu/public-menu";
import { getDb } from "@/adapters/db/client";
import { catalogLabels } from "@/modules/menu/labels";
import { getPublicMenu } from "@/modules/menu/service";
import { publicMenuPath } from "@/lib/routes";

type Search = Promise<{ sucursal?: string }>;
type Params = Promise<{ codigo: string }>;

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { codigo } = await params;
  const menu = await getPublicMenu(getDb(), codigo);
  if (menu.kind === "missing") return { title: "Menú" };
  const title =
    menu.kind === "unavailable"
      ? menu.merchantName
      : `${catalogLabels(menu.catalogKind).noun} · ${menu.merchantName}`;
  return { title, robots: { index: false, follow: false } };
}

export default function PublicMenuPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Search;
}) {
  return <MenuContent params={params} searchParams={searchParams} />;
}

async function MenuContent({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Search;
}) {
  const [{ codigo }, query] = await Promise.all([params, searchParams]);
  const menu = await getPublicMenu(getDb(), codigo, query.sucursal);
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
                  href={publicMenuPath(menu.publicCode, branch.id)}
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
    <AppShell>
      <PublicMenu
        publicCode={menu.publicCode}
        merchantName={menu.merchantName}
        title={labels.noun}
        branches={menu.branches}
        branch={menu.branch}
        offers={menu.offers}
      />
    </AppShell>
  );
}
