import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Plus, Store } from "lucide-react";
import { getDb } from "@/adapters/db/client";
import {
  renameMerchantAction,
  setMerchantEnabledAction,
  switchMerchantAction,
} from "@/app/(aplicacion)/negocios/actions";
import { Logo } from "@/components/brand/logo";
import { ContextSwitches } from "@/components/home/context-switches";
import { AdminContextHeader } from "@/components/merchant/admin-context-header";
import { ManagedEntityRow } from "@/components/merchant/managed-entity-row";
import { AppBar, AppRail, AppSidebar } from "@/components/shell/app-nav";
import { AppShell } from "@/components/ui/app-shell";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";
import { findActiveBranchForUser } from "@/modules/branches/service";
import { requireMerchantContext } from "@/modules/identity/guards";
import { listMerchantsForUser } from "@/modules/identity/merchant-access";
import { businessesPath, newBusinessPath } from "@/lib/routes";
import { cn } from "@/lib/utils";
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
  const { userId, merchantId } = await requireMerchantContext();
  const db = getDb();

  let memberships;
  let activeBranch;
  try {
    [memberships, activeBranch] = await Promise.all([
      listMerchantsForUser(db, userId, { includeDisabled: true }),
      findActiveBranchForUser(db, userId, merchantId),
    ]);
  } catch {
    return <ListError desde={desde} />;
  }

  const active = memberships.find((merchant) => merchant.id === merchantId);
  const context = {
    merchantName: active?.name ?? "Tu comercio",
    branchName: activeBranch.name,
    desde,
  };
  const addHref = newBusinessPath(desde);
  const addLabel = "Agregar negocio";

  return (
    <AppShell
      frame="workspace"
      sideNav={
        <>
          <AppSidebar current="negocios" className="g01-desktop-sidebar" />
          <AppRail
            current="negocios"
            className="g01-tablet-rail lg:my-6 lg:w-24"
          />
        </>
      }
      bottomNav={<AppBar current="negocios" collapse />}
      workspaceHeader={<AdminContextHeader {...context} />}
    >
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3 md:mb-6 xl:mb-8">
        <h1 className="text-2xl font-bold text-foreground xl:text-3xl">
          Tus negocios
        </h1>
        <div className="flex w-full items-center gap-4 min-[390px]:w-auto xl:gap-6">
          <ContextSwitches
            {...context}
            compact
            className="hidden max-w-[35rem] xl:flex"
          />
          <Link
            href={addHref}
            className={cn(
              buttonVariants({ variant: "primary", size: "md" }),
              "w-full shrink-0 whitespace-nowrap px-3 min-[390px]:w-auto",
            )}
          >
            <Plus aria-hidden="true" />
            {addLabel}
          </Link>
        </div>
      </header>

      {memberships.length === 0 ? (
        <EmptyState
          icon={Store}
          title="Aún no tienes negocios"
          description="Crea un negocio para empezar a cobrar."
          action={
            <Link
              href={addHref}
              className={buttonVariants({ variant: "primary", size: "md" })}
            >
              <Plus aria-hidden="true" />
              {addLabel}
            </Link>
          }
        />
      ) : (
        <div className="md:rounded-lg md:border md:border-border md:bg-surface xl:overflow-hidden">
          <div className="hidden xl:grid xl:grid-cols-[28px_minmax(0,1fr)_16rem_28rem] xl:items-center xl:gap-x-3 xl:border-b xl:border-border xl:bg-surface-subtle xl:px-4 xl:py-3 xl:text-base xl:font-bold xl:text-foreground">
            <span className="xl:col-span-2">Nombre</span>
            <span>Estado</span>
            <span>Acciones</span>
          </div>
          <ul className="flex flex-col gap-3 md:gap-0 md:divide-y md:divide-border">
            {memberships.map((merchant) => (
              <ManagedEntityRow
                key={merchant.id}
                adaptive
                id={merchant.id}
                name={merchant.name}
                isActive={merchant.isActive}
                disabled={merchant.disabledAt != null}
                idField="merchantId"
                desde={desde}
                enabledLabel="Habilitado"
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
        </div>
      )}
    </AppShell>
  );
}

function ListError({ desde }: { desde: string }) {
  return (
    <AppShell
      frame="workspace"
      sideNav={
        <>
          <AppSidebar current="negocios" className="g01-desktop-sidebar" />
          <AppRail
            current="negocios"
            className="g01-tablet-rail lg:my-6 lg:w-24"
          />
        </>
      }
      bottomNav={<AppBar current="negocios" collapse />}
      workspaceHeader={
        <div className="px-4 pt-3 min-[360px]:px-5 md:px-6 md:pt-6 lg:pl-[8.25rem] lg:pt-11 xl:hidden">
          <div className="flex rounded-lg border border-border bg-surface p-3 md:border-0 md:bg-transparent md:p-0">
            <Logo className="h-10 shrink-0 md:h-11" />
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <h1 className="text-2xl font-bold text-foreground xl:text-3xl">
          Tus negocios
        </h1>
        <Notice
          tone="error"
          label="No pudimos cargar tus negocios"
          action={
            <Link
              href={businessesPath(desde)}
              className={cn(
                buttonVariants({ variant: "outline", size: "md" }),
                "self-start",
              )}
            >
              Reintentar
            </Link>
          }
        >
          Revisa tu conexión e inténtalo de nuevo.
        </Notice>
      </div>
    </AppShell>
  );
}

function ListSkeleton() {
  return (
    <AppShell frame="workspace">
      <div className="flex flex-col gap-4" aria-hidden="true">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-36 rounded-lg" />
        <Skeleton className="h-36 rounded-lg" />
      </div>
    </AppShell>
  );
}
