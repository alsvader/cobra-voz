import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Keyboard } from "lucide-react";
import { getDb } from "@/adapters/db/client";
import { BranchScopeLink } from "@/components/merchant/branch-scope-link";
import { Logo } from "@/components/brand/logo";
import { ContextSwitches } from "@/components/home/context-switches";
import { OperationShortcuts } from "@/components/home/operation-shortcuts";
import { ReceivedToday } from "@/components/home/received-today";
import { AppShell } from "@/components/ui/app-shell";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { OlderUnconfirmedChargesLink } from "@/components/charge/older-unconfirmed-charges-link";
import { PendingChargeNotice } from "@/components/charge/pending-charge-notice";
import { UnconfirmedChargesNotice } from "@/components/charge/unconfirmed-charges-notice";
import { VoiceCapture } from "@/components/charge/voice-capture";
import { AllSalesLink } from "@/components/sales/all-sales-link";
import { MovementHistory } from "@/components/sales/movement-history";
import { RefreshOnShow } from "@/components/sales/refresh-on-show";
import { AppBar, AppRail, AppSidebar } from "@/components/shell/app-nav";
import {
  hasPendingCharge,
  unconfirmedChargeWindow,
} from "@/modules/charges/service";
import {
  findActiveBranchForUser,
  listBranchesForMerchant,
} from "@/modules/branches/service";
import { requireMerchantContext } from "@/modules/identity/guards";
import { listMerchantsForUser } from "@/modules/identity/merchant-access";
import { getDailySummary, listRecentMovements } from "@/modules/sales/service";
import { ROUTES } from "@/lib/routes";
import { parseSalesScope } from "@/modules/sales/filter";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Inicio",
  description: "Cobra con la voz y consulta tus ventas.",
};

type Search = Promise<{ alcance?: string }>;

export default function InicioPage({ searchParams }: { searchParams: Search }) {
  return (
    <Suspense
      fallback={
        <AppShell frame="workspace">
          <HomeSkeleton />
        </AppShell>
      }
    >
      <HomeContent searchParams={searchParams} />
    </Suspense>
  );
}

async function HomeContent({ searchParams }: { searchParams: Search }) {
  const params = await searchParams;
  const { merchantId, userId } = await requireMerchantContext();
  const db = getDb();
  const activeBranch = await findActiveBranchForUser(db, userId, merchantId);
  const branchList = await listBranchesForMerchant(
    db,
    merchantId,
    activeBranch.id,
    { includeDisabled: true },
  );
  const enabledBranchCount = branchList.filter(
    (branch) => branch.disabledAt == null,
  ).length;
  const scope =
    enabledBranchCount < 2 ? "sucursal" : parseSalesScope(params.alcance);
  const branchFilter = scope === "negocio" ? undefined : activeBranch.id;
  const [memberships, pending, summary, recent] = await Promise.all([
    listMerchantsForUser(db, userId, { includeDisabled: true }),
    hasPendingCharge({ db }, merchantId),
    getDailySummary({ db }, merchantId, branchFilter),
    listRecentMovements({ db }, merchantId, branchFilter),
  ]);
  const active = memberships.find((merchant) => merchant.id === merchantId);
  const unconfirmed = await unconfirmedChargeWindow({ db }, merchantId);
  const context = {
    merchantName: active?.name ?? "Tu comercio",
    branchName: activeBranch.name,
    desde: ROUTES.app,
  };

  return (
    <AppShell
      frame="workspace"
      sideNav={
        <>
          <AppSidebar current="inicio" className="g01-desktop-sidebar" />
          <AppRail
            current="inicio"
            className="g01-tablet-rail lg:my-6 lg:w-24"
          />
        </>
      }
      bottomNav={<AppBar current="inicio" collapse />}
      workspaceHeader={
        <div className="px-4 pt-3 min-[360px]:px-5 md:flex md:items-center md:justify-between md:gap-6 md:px-6 md:pt-6 lg:pl-[8.25rem] lg:pt-11 xl:hidden">
          <div className="flex flex-col gap-2 rounded-lg border border-border bg-surface p-3 md:w-full md:flex-row md:items-center md:justify-between md:gap-6 md:border-0 md:bg-transparent md:p-0">
            <Logo className="h-10 shrink-0 md:h-11" />
            <ContextSwitches
              {...context}
              compact
              className="md:max-w-[35rem]"
            />
          </div>
        </div>
      }
    >
      <RefreshOnShow />
      <header className="mb-4 hidden items-center justify-between gap-6 xl:mb-10 xl:flex">
        <h1 className="text-3xl font-bold text-foreground">Inicio</h1>
        <ContextSwitches {...context} compact className="max-w-[35rem]" />
      </header>

      <div className="flex flex-col gap-4 md:grid md:grid-cols-2 md:items-start lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] xl:gap-6">
        <div className="contents md:flex md:min-w-0 md:flex-col md:gap-4 xl:gap-10">
          <section
            id="cobro-voz"
            aria-label="Cobrar"
            className="order-2 flex scroll-mt-4 flex-col gap-3 md:order-none md:rounded-lg md:border md:border-border md:bg-surface md:p-4 lg:gap-4 lg:p-5 xl:min-h-[21rem] xl:justify-between xl:p-6"
          >
            <h2 className="text-xl font-bold text-foreground max-md:sr-only lg:text-2xl xl:text-3xl">
              Cobros
            </h2>
            <VoiceCapture
              appearance="bar"
              enabled={Boolean(process.env.OPENAI_API_KEY?.trim())}
            />
            <Link
              href={ROUTES.confirmAmount}
              className={cn(
                buttonVariants({ variant: "outline", size: "md" }),
                "w-full border-border-interactive text-lg font-bold md:text-xl lg:h-14 lg:[&_svg]:size-6 xl:h-16 xl:text-2xl xl:[&_svg]:size-8",
              )}
            >
              <Keyboard aria-hidden="true" />
              Cobro manual
            </Link>
            {pending ? <PendingChargeNotice /> : null}
          </section>
          <div className="order-3 md:order-none md:rounded-lg md:border md:border-border md:bg-surface md:p-4 lg:p-5 xl:p-6">
            <OperationShortcuts />
          </div>
        </div>

        <div className="contents md:flex md:min-w-0 md:flex-col md:gap-4 xl:gap-5">
          <div className="order-1 flex flex-col gap-3 md:order-none">
            <ReceivedToday
              totalCents={summary.totalCents}
              count={summary.count}
            />
            {enabledBranchCount > 1 ? (
              <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 rounded-md border border-border bg-surface px-3 md:px-4">
                <p className="text-sm font-medium text-ink-500">
                  Ámbito:{" "}
                  <span className="font-semibold text-foreground">
                    {scope === "negocio"
                      ? "Todo el negocio"
                      : activeBranch.name}
                  </span>
                </p>
                <BranchScopeLink
                  branchCount={enabledBranchCount}
                  scope={scope}
                  surface="inicio"
                />
              </div>
            ) : null}
          </div>
          <section
            aria-label="Movimientos recientes"
            className="order-4 flex flex-col gap-3 md:order-none md:rounded-lg md:border md:border-border md:bg-surface md:p-3 lg:p-4 xl:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="shrink-0 text-xl font-bold text-foreground lg:text-2xl xl:text-3xl">
                Movimientos recientes
              </h2>
              {recent.nextCursor ? <AllSalesLink /> : null}
            </div>
            {unconfirmed.today ? (
              <UnconfirmedChargesNotice allBranches={enabledBranchCount > 1} />
            ) : null}
            {!unconfirmed.today && unconfirmed.older ? (
              <OlderUnconfirmedChargesLink
                allBranches={enabledBranchCount > 1}
              />
            ) : null}
            <MovementHistory
              variant="recent"
              from="inicio"
              initial={recent.movements}
            />
          </section>
        </div>
      </div>
    </AppShell>
  );
}

function HomeSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-hidden="true">
      <Skeleton className="h-24 rounded-lg" />
      <Skeleton className="h-28 rounded-lg" />
      <Skeleton className="h-14 rounded-button" />
    </div>
  );
}
