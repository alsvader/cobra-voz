import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getDb } from "@/adapters/db/client";
import {
  renameBranchAction,
  setBranchEnabledAction,
  switchBranchAction,
} from "@/app/(aplicacion)/sucursales/actions";
import { ManagedEntityRow } from "@/components/merchant/managed-entity-row";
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
import {
  BRANCH_NAME_MESSAGE,
  BRANCH_NAME_TAKEN_MESSAGE,
} from "@/modules/branches/service";

export const metadata: Metadata = {
  title: "Sucursales",
  description: "Elige, edita o deshabilita una sucursal.",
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
  const branches = await listBranchesForMerchant(db, merchantId, active.id, {
    includeDisabled: true,
  });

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
            <ManagedEntityRow
              key={branch.id}
              id={branch.id}
              name={branch.name}
              isActive={branch.isActive}
              disabled={branch.disabledAt != null}
              idField="branchId"
              desde={desde}
              enabledLabel="Habilitada"
              disabledLabel="Deshabilitada"
              useLabel="Usar esta sucursal"
              nameLabel="Nombre de la sucursal"
              invalidNameMessage={BRANCH_NAME_MESSAGE}
              nameTakenMessage={BRANCH_NAME_TAKEN_MESSAGE}
              missingMessage="No encontramos esa sucursal."
              lastEnabledMessage="Es la única sucursal que puedes usar."
              disableTitle="Deshabilitar esta sucursal"
              disableDescription="Deja de usarse para cobrar. Los cobros que ya tiene se quedan. Puedes volver a habilitarla."
              disableActiveDescription="Vas a pasar a la sucursal habilitada más antigua."
              switchAction={switchBranchAction}
              renameAction={renameBranchAction}
              setEnabledAction={setBranchEnabledAction}
            />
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
