import type { Metadata } from "next";
import { Suspense } from "react";
import { getDb } from "@/adapters/db/client";
import { AppNav } from "@/components/sales/app-nav";
import { DailySummary } from "@/components/sales/daily-summary";
import { MovementHistory } from "@/components/sales/movement-history";
import { MovementPeriodFilter } from "@/components/sales/movement-period-filter";
import { MovementStatusFilter } from "@/components/sales/movement-status-filter";
import { RefreshOnShow } from "@/components/sales/refresh-on-show";
import { BranchNameControl } from "@/components/merchant/branch-name-control";
import { BranchScopeLink } from "@/components/merchant/branch-scope-link";
import { MerchantNameControl } from "@/components/merchant/merchant-name-control";
import { AppShell } from "@/components/ui/app-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { requireMerchantContext } from "@/modules/identity/guards";
import { listMerchantsForUser } from "@/modules/identity/merchant-access";
import {
  findActiveBranchForUser,
  listBranchesForMerchant,
} from "@/modules/branches/service";
import {
  parseMonthCut,
  parseMovementPeriod,
  parseMovementStatus,
  parseSalesPage,
  parseSalesScope,
} from "@/modules/sales/filter";
import {
  getDailySummary,
  getMerchantTimeZone,
  listMovements,
  SALES_PAGE_SIZE,
} from "@/modules/sales/service";
import { ROUTES } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Ventas",
  description: "Total de hoy e historial de movimientos.",
};

type Search = Promise<{
  estado?: string;
  periodo?: string;
  corte?: string;
  pagina?: string;
  alcance?: string;
}>;

export default function VentasPage({ searchParams }: { searchParams: Search }) {
  return (
    <AppShell bottomNav={<AppNav current="ventas" />}>
      <Suspense fallback={<SalesSkeleton />}>
        <SalesContent searchParams={searchParams} />
      </Suspense>
    </AppShell>
  );
}

async function SalesContent({ searchParams }: { searchParams: Search }) {
  const { merchantId, userId } = await requireMerchantContext();
  const params = await searchParams;
  const status = parseMovementStatus(params.estado);
  const period = parseMovementPeriod(params.periodo);
  const cut = parseMonthCut(params.corte);
  const requestedPage = parseSalesPage(params.pagina);
  const db = getDb();
  const now = new Date();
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
  const [memberships, summary, page, timeZone] = await Promise.all([
    listMerchantsForUser(db, userId, { includeDisabled: true }),
    getDailySummary({ db, now: () => now }, merchantId, branchFilter),
    listMovements({ db, now: () => now }, merchantId, {
      branchId: branchFilter,
      status,
      period,
      cut,
      page: requestedPage,
    }),
    getMerchantTimeZone({ db }, merchantId),
  ]);
  const history = page.ok
    ? page
    : {
        movements: [],
        page: 1,
        pageSize: SALES_PAGE_SIZE,
        total: 0,
      };

  return (
    <div className="flex flex-col gap-6 py-4">
      <RefreshOnShow />
      <div className="flex flex-col gap-1">
        <MerchantNameControl
          name={
            memberships.find((merchant) => merchant.id === merchantId)?.name ??
            "Tu comercio"
          }
          merchantCount={memberships.length}
          desde={ROUTES.sales}
        />
        <BranchNameControl
          name={activeBranch.name}
          branchCount={branchList.length}
          desde={ROUTES.sales}
        />
        <h1 className="text-xl font-bold text-foreground">Ventas</h1>
      </div>
      <DailySummary
        variant="full"
        totalCents={summary.totalCents}
        count={summary.count}
      />
      <section aria-label="Movimientos" className="flex flex-col gap-3">
        <h2 className="text-base font-semibold text-foreground">Movimientos</h2>
        <BranchScopeLink
          branchCount={enabledBranchCount}
          scope={scope}
          surface="ventas"
          status={status}
          period={period}
          cut={cut}
        />
        <MovementPeriodFilter
          status={status}
          period={period}
          cut={cut}
          timeZone={timeZone}
          now={now}
          scope={scope}
        />
        <MovementStatusFilter
          status={status}
          period={period}
          cut={cut}
          scope={scope}
        />
        <MovementHistory
          variant="history"
          from="ventas"
          status={status}
          period={period}
          cut={cut}
          scope={scope}
          initial={history.movements}
          page={history.page}
          pageSize={history.pageSize}
          total={history.total}
        />
      </section>
    </div>
  );
}

function SalesSkeleton() {
  return (
    <div className="flex flex-col gap-6 py-4" aria-hidden="true">
      <Skeleton className="h-8 w-32" />
      <Skeleton className="h-28 rounded-lg" />
      <Skeleton className="h-16 rounded-md" />
      <Skeleton className="h-16 rounded-md" />
    </div>
  );
}
