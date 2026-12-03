import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getDb } from "@/adapters/db/client";
import { switchBranchAction } from "@/app/(aplicacion)/sucursales/actions";
import { AppShell } from "@/components/ui/app-shell";
import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import {
  findActiveBranchForUser,
  listBranchesForMerchant,
} from "@/modules/branches/service";
import { requireMerchantContext } from "@/modules/identity/guards";
import { newBranchPath, returnPath } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Sucursales",
  description: "Elige la sucursal activa o agrega otra.",
};

type Search = Promise<{ desde?: string }>;

export default function SucursalesPage({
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
  const { userId, merchantId } = await requireMerchantContext();
  const db = getDb();
  const active = await findActiveBranchForUser(db, userId, merchantId);
  const branches = await listBranchesForMerchant(db, merchantId, active.id);

  return (
    <AppShell
      header={
        <PageHeader
          title="Sucursales"
          backHref={returnPath(desde)}
          backLabel="Volver"
        />
      }
    >
      <div className="flex flex-col gap-6 py-4">
        <ul className="flex flex-col gap-3">
          {branches.map((branch) => (
            <li
              key={branch.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface p-4 shadow-card"
            >
              <p className="min-w-0 truncate text-base font-semibold text-foreground">
                {branch.name}
              </p>
              {branch.isActive ? (
                <span className="shrink-0 text-sm font-semibold text-teal-700">
                  Activa
                </span>
              ) : (
                <form action={switchBranchAction}>
                  <input type="hidden" name="branchId" value={branch.id} />
                  <input type="hidden" name="desde" value={desde} />
                  <button
                    type="submit"
                    className={buttonVariants({
                      variant: "outline",
                      size: "md",
                    })}
                  >
                    Usar esta sucursal
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
        <Link
          href={newBranchPath(desde)}
          className={buttonVariants({ variant: "primary", size: "lg" })}
        >
          Agregar sucursal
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
        <Skeleton className="h-14 rounded-button" />
      </div>
    </AppShell>
  );
}
