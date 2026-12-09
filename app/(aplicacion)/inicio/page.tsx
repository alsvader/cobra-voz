import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Keyboard, Package, QrCode, Settings } from "lucide-react";
import { getDb } from "@/adapters/db/client";
import { BranchNameControl } from "@/components/merchant/branch-name-control";
import { BranchScopeLink } from "@/components/merchant/branch-scope-link";
import { MerchantNameControl } from "@/components/merchant/merchant-name-control";
import { AppShell } from "@/components/ui/app-shell";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { OlderUnconfirmedChargesLink } from "@/components/charge/older-unconfirmed-charges-link";
import { PendingChargeNotice } from "@/components/charge/pending-charge-notice";
import { UnconfirmedChargesNotice } from "@/components/charge/unconfirmed-charges-notice";
import { VoiceCapture } from "@/components/charge/voice-capture";
import { AllSalesLink } from "@/components/sales/all-sales-link";
import { AppNav } from "@/components/sales/app-nav";
import { DailySummary } from "@/components/sales/daily-summary";
import { MovementHistory } from "@/components/sales/movement-history";
import { RefreshOnShow } from "@/components/sales/refresh-on-show";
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
    <AppShell bottomNav={<AppNav current="inicio" />}>
      {/* El contenido depende de la sesión: se resuelve en la petición, tras Suspense. */}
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

  return (
    <>
      <RefreshOnShow />
      <header className="-mx-4 flex min-h-16 items-center justify-between gap-2 px-4 min-[360px]:-mx-5 min-[360px]:px-5">
        <div className="min-w-0 flex-1">
          <MerchantNameControl
            name={active?.name ?? "Tu comercio"}
            merchantCount={memberships.length}
            desde={ROUTES.app}
          />
          <BranchNameControl
            name={activeBranch.name}
            branchCount={branchList.length}
            desde={ROUTES.app}
          />
        </div>
        <Link
          href={ROUTES.settings}
          aria-label="Configuración"
          className="flex size-11 shrink-0 items-center justify-center rounded-md text-foreground hover:bg-muted"
        >
          <Settings aria-hidden="true" className="size-5" />
        </Link>
      </header>

      {/* P01: la voz es la acción dominante; la captura manual siempre está a mano. */}
      <h1 className="sr-only">Inicio</h1>
      <section
        aria-label="Cobrar"
        className="flex flex-col items-center gap-6 py-8"
      >
        <VoiceCapture enabled={Boolean(process.env.OPENAI_API_KEY?.trim())} />

        <Link
          href={ROUTES.confirmAmount}
          className={cn(
            buttonVariants({ variant: "outline", size: "md" }),
            "w-full",
          )}
        >
          <Keyboard aria-hidden="true" />
          Ingresar importe manualmente
        </Link>
        <Link
          href={ROUTES.caja}
          className={cn(
            buttonVariants({ variant: "secondary", size: "md" }),
            "w-full",
          )}
        >
          <Package aria-hidden="true" />
          Cobrar productos
        </Link>
        <Link
          href={ROUTES.counter}
          className={cn(
            buttonVariants({ variant: "secondary", size: "md" }),
            "w-full",
          )}
        >
          <QrCode aria-hidden="true" />
          QR del mostrador
        </Link>

        {pending ? <PendingChargeNotice /> : null}
      </section>

      <section aria-label="Hoy" className="flex flex-col gap-4 pb-4">
        <DailySummary
          variant="compact"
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
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-foreground">
              Movimientos recientes
            </h2>
            {recent.nextCursor ? <AllSalesLink /> : null}
          </div>
          <MovementHistory
            variant="recent"
            from="inicio"
            initial={recent.movements}
          />
        </div>
      </section>
    </>
  );
}

function HomeSkeleton() {
  return (
    <div className="flex flex-col gap-6 py-4" aria-hidden="true">
      <Skeleton className="h-10 w-2/3" />
      <Skeleton className="mx-auto size-28 rounded-full" />
      <Skeleton className="h-14 rounded-button" />
    </div>
  );
}
