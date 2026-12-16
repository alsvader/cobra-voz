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
    <AppShell
      frame="workspace"
      sideNav={
        <>
          <AppSidebar current="inicio" />
          <AppRail current="inicio" />
        </>
      }
      bottomNav={<AppBar current="inicio" collapse />}
    >
      <Suspense fallback={<HomeSkeleton />}>
        <HomeContent searchParams={searchParams} />
      </Suspense>
    </AppShell>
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
    <>
      <RefreshOnShow />
      <header className="mb-6 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-[28px] font-bold leading-9 text-foreground max-lg:sr-only">
            Inicio
          </h1>
          <ContextSwitches {...context} className="hidden max-w-xl lg:flex" />
        </div>
        <div className="rounded-lg border border-border bg-surface p-4 md:hidden">
          <Logo />
          <ContextSwitches {...context} className="mt-3" />
        </div>
        <div className="hidden items-center justify-between gap-4 md:flex lg:hidden">
          <Logo />
          <ContextSwitches {...context} className="max-w-xl" />
        </div>
      </header>

      <div className="flex flex-col gap-6 md:grid md:grid-cols-2 md:items-start">
        <div className="contents md:flex md:flex-col md:gap-6">
          <section
            id="cobro-voz"
            aria-label="Cobrar"
            className="order-2 flex scroll-mt-4 flex-col gap-3 md:order-none"
          >
            <h2 className="text-lg font-semibold text-foreground max-md:sr-only">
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
                "w-full border-border-interactive",
              )}
            >
              <Keyboard aria-hidden="true" />
              Cobro manual
            </Link>
            {pending ? <PendingChargeNotice /> : null}
          </section>
          <div className="order-3 md:order-none">
            <OperationShortcuts />
          </div>
        </div>

        <div className="contents md:flex md:flex-col md:gap-6">
          <div className="order-1 flex flex-col gap-3 md:order-none">
            <ReceivedToday
              totalCents={summary.totalCents}
              count={summary.count}
            />
            <BranchScopeLink
              branchCount={enabledBranchCount}
              scope={scope}
              surface="inicio"
            />
            {unconfirmed.today ? <UnconfirmedChargesNotice /> : null}
            {!unconfirmed.today && unconfirmed.older ? (
              <OlderUnconfirmedChargesLink />
            ) : null}
          </div>
          <section
            aria-label="Movimientos recientes"
            className="order-4 flex flex-col gap-3 md:order-none"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-foreground">
                Movimientos recientes
              </h2>
              {recent.nextCursor ? <AllSalesLink /> : null}
            </div>
            <MovementHistory
              variant="recent"
              from="inicio"
              initial={recent.movements}
            />
          </section>
        </div>
      </div>
    </>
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
