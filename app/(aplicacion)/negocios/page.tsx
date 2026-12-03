import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getDb } from "@/adapters/db/client";
import {
  renameMerchantAction,
  setMerchantEnabledAction,
  switchMerchantAction,
} from "@/app/(aplicacion)/negocios/actions";
import { ManagedEntityRow } from "@/components/merchant/managed-entity-row";
import { AppShell } from "@/components/ui/app-shell";
import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { requireMerchantContext } from "@/modules/identity/guards";
import { listMerchantsForUser } from "@/modules/identity/merchant-access";
import { newBusinessPath, returnPath } from "@/lib/routes";
import {
  MERCHANT_NAME_MESSAGE,
  MERCHANT_NAME_TAKEN_MESSAGE,
} from "@/modules/merchant/name";

export const metadata: Metadata = {
  title: "Tus negocios",
  description: "Elige, edita o deshabilita un negocio.",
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
  const memberships = await listMerchantsForUser(getDb(), userId, {
    includeDisabled: true,
  });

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
            <ManagedEntityRow
              key={merchant.id}
              id={merchant.id}
              name={merchant.name}
              isActive={merchant.isActive}
              disabled={merchant.disabledAt != null}
              idField="merchantId"
              desde={desde}
              activeLabel="Activo"
              disabledLabel="Deshabilitado"
              useLabel="Usar este negocio"
              nameLabel="Nombre del negocio"
              invalidNameMessage={MERCHANT_NAME_MESSAGE}
              nameTakenMessage={MERCHANT_NAME_TAKEN_MESSAGE}
              missingMessage="No encontramos ese negocio."
              lastEnabledMessage="Es el único negocio que puedes usar."
              disableTitle="Deshabilitar este negocio"
              disableDescription="Deja de usarse para cobrar. Los cobros que ya tiene se quedan. Puedes volver a habilitarlo."
              disableActiveDescription="Vas a pasar al negocio habilitado más antiguo."
              switchAction={switchMerchantAction}
              renameAction={renameMerchantAction}
              setEnabledAction={setMerchantEnabledAction}
            />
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
