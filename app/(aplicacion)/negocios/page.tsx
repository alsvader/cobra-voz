import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getDb } from "@/adapters/db/client";
import { switchMerchantAction } from "@/app/(aplicacion)/negocios/actions";
import { AppShell } from "@/components/ui/app-shell";
import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { requireMerchantContext } from "@/modules/identity/guards";
import { listMerchantsForUser } from "@/modules/identity/merchant-access";
import { newBusinessPath, returnPath } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Tus negocios",
  description: "Elige el negocio activo o agrega otro.",
};

type Search = Promise<{ desde?: string }>;

export default function NegociosPage({
  searchParams,
}: {
  searchParams: Search;
}) {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <ListContent searchParams={searchParams} />
    </Suspense>
  );
}

async function ListContent({ searchParams }: { searchParams: Search }) {
  const params = await searchParams;
  const desde = params.desde ?? "";
  const { userId } = await requireMerchantContext();
  const memberships = await listMerchantsForUser(getDb(), userId);

  return (
    <AppShell
      header={
        <PageHeader
          title="Tus negocios"
          backHref={returnPath(desde)}
          backLabel="Volver"
        />
      }
    >
      <div className="flex flex-col gap-6 py-4">
        <ul className="flex flex-col gap-3">
          {memberships.map((merchant) => (
            <li
              key={merchant.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface p-4 shadow-card"
            >
              <p className="min-w-0 truncate text-base font-semibold text-foreground">
                {merchant.name}
              </p>
              {merchant.isActive ? (
                <span className="shrink-0 text-sm font-semibold text-teal-700">
                  Activo
                </span>
              ) : (
                <form action={switchMerchantAction}>
                  <input type="hidden" name="merchantId" value={merchant.id} />
                  <input type="hidden" name="desde" value={desde} />
                  <button
                    type="submit"
                    className={buttonVariants({
                      variant: "outline",
                      size: "md",
                    })}
                  >
                    Usar este negocio
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
        <Link
          href={newBusinessPath(desde)}
          className={buttonVariants({ variant: "primary", size: "lg" })}
        >
          Agregar negocio
        </Link>
      </div>
    </AppShell>
  );
}

function ListSkeleton() {
  return (
    <AppShell>
      <div className="flex flex-col gap-3 py-4" aria-hidden="true">
        <Skeleton className="h-16 rounded-lg" />
        <Skeleton className="h-16 rounded-lg" />
        <Skeleton className="h-14 rounded-button" />
      </div>
    </AppShell>
  );
}
