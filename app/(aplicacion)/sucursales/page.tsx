import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { MapPin, Plus } from "lucide-react";
import { getDb } from "@/adapters/db/client";
import {
  renameBranchAction,
  setBranchEnabledAction,
  switchBranchAction,
} from "@/app/(aplicacion)/sucursales/actions";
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
import {
  BRANCH_NAME_MESSAGE,
  BRANCH_NAME_TAKEN_MESSAGE,
  findActiveBranchForUser,
  listBranchesForMerchant,
} from "@/modules/branches/service";
import { requireMerchantContext } from "@/modules/identity/guards";
import { getMerchantProfile } from "@/modules/merchant/service";
import { branchesPath, newBranchPath } from "@/lib/routes";
import { cn } from "@/lib/utils";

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

  let profile;
  let active;
  let branches;
  try {
    [profile, active] = await Promise.all([
      getMerchantProfile(db, merchantId),
      findActiveBranchForUser(db, userId, merchantId),
    ]);
    branches = await listBranchesForMerchant(db, merchantId, active.id, {
      includeDisabled: true,
    });
  } catch {
    return <ListError desde={desde} />;
  }

  const context = {
    merchantName: profile?.name ?? "Tu comercio",
    branchName: active.name,
    desde,
  };
  const addHref = newBranchPath(desde);
  const addLabel = "Agregar sucursal";

  return (
    <AppShell
      frame="workspace"
      sideNav={
        <>
          <AppSidebar current="sucursales" className="g01-desktop-sidebar" />
          <AppRail
            current="sucursales"
            className="g01-tablet-rail lg:my-6 lg:w-24"
          />
        </>
      }
      bottomNav={<AppBar current="sucursales" collapse />}
      workspaceHeader={<AdminContextHeader {...context} />}
    >
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3 md:mb-6 xl:mb-8">
        <h1 className="text-2xl font-bold text-foreground xl:text-3xl">
          Sucursales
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

      {branches.length === 0 ? (
        <EmptyState
          icon={MapPin}
          title="Aún no tienes sucursales"
          description="Crea una sucursal para empezar a cobrar en ella."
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
            {branches.map((branch) => (
              <ManagedEntityRow
                key={branch.id}
                adaptive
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
          <AppSidebar current="sucursales" className="g01-desktop-sidebar" />
          <AppRail
            current="sucursales"
            className="g01-tablet-rail lg:my-6 lg:w-24"
          />
        </>
      }
      bottomNav={<AppBar current="sucursales" collapse />}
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
          Sucursales
        </h1>
        <Notice
          tone="error"
          label="No pudimos cargar tus sucursales"
          action={
            <Link
              href={branchesPath(desde)}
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
