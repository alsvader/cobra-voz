import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Store } from "lucide-react";
import { getDb } from "@/adapters/db/client";
import { PeyNotConfiguredError, getPeyAdapter } from "@/adapters/pey";
import { Logo } from "@/components/brand/logo";
import { ContextSwitches } from "@/components/home/context-switches";
import { CounterScreen } from "@/components/counter/counter-screen";
import { RefreshOnShow } from "@/components/sales/refresh-on-show";
import { AppBar, AppRail, AppSidebar } from "@/components/shell/app-nav";
import { AppShell } from "@/components/ui/app-shell";
import { buttonVariants } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { ROUTES } from "@/lib/routes";
import { isLocalCounterTestAllowed } from "@/modules/counter/local-test";
import {
  ensureCounterQr,
  listCounterPayments,
} from "@/modules/counter/service";
import type { CounterPaymentDto } from "@/modules/counter/types";
import { findActiveBranchForUser } from "@/modules/branches/service";
import { requireMerchantContext } from "@/modules/identity/guards";
import { getMerchantProfile } from "@/modules/merchant/service";

export const metadata: Metadata = {
  title: "Mostrador",
  description: "Código fijo para que el cliente escriba el importe y pague.",
};

export default function MostradorPage() {
  return (
    <Suspense fallback={<MostradorSkeleton />}>
      <MostradorContent />
    </Suspense>
  );
}

async function MostradorContent() {
  const { merchantId, userId } = await requireMerchantContext();
  const db = getDb();
  const profile = await getMerchantProfile(db, merchantId);
  const activeBranch = await findActiveBranchForUser(db, userId, merchantId);

  let qr;
  try {
    qr = await ensureCounterQr(
      { db, pey: getPeyAdapter() },
      merchantId,
      activeBranch.id,
    );
  } catch (error) {
    qr =
      error instanceof PeyNotConfiguredError
        ? { status: "not_configured" as const }
        : null;
  }

  let payments: CounterPaymentDto[] = [];
  let paymentsFailed = false;
  if (qr?.status === "ready") {
    try {
      payments = await listCounterPayments(
        db,
        merchantId,
        undefined,
        activeBranch.id,
      );
    } catch {
      paymentsFailed = true;
    }
  }

  const context = {
    merchantName: profile?.name ?? "Tu comercio",
    branchName: activeBranch.name,
    desde: ROUTES.counter,
  };

  return (
    <AppShell
      frame="workspace"
      sideNav={
        <>
          <AppSidebar current="mostrador" className="g01-desktop-sidebar" />
          <AppRail
            current="mostrador"
            className="g01-tablet-rail lg:my-6 lg:w-24"
          />
        </>
      }
      bottomNav={<AppBar current="mostrador" collapse />}
      workspaceHeader={
        <div className="px-4 pt-3 min-[360px]:px-5 md:flex md:items-center md:justify-between md:gap-6 md:px-6 md:pt-6 lg:pl-[8.25rem] lg:pt-11 xl:hidden print:hidden">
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
      <header className="mb-4 hidden items-center justify-between gap-6 xl:mb-10 xl:flex print:hidden">
        <h1 className="text-3xl font-bold text-foreground">Mostrador</h1>
        <ContextSwitches {...context} compact className="max-w-[35rem]" />
      </header>
      <h1 className="mb-4 flex min-h-12 items-center gap-3 rounded-lg bg-primary px-4 text-2xl font-bold text-primary-foreground xl:hidden print:hidden">
        <Store aria-hidden="true" className="size-7 shrink-0" />
        Mostrador
      </h1>
      {qr?.status === "ready" ? (
        <CounterScreen
          key={activeBranch.id}
          branchId={activeBranch.id}
          merchantName={profile?.name ?? "Tu comercio"}
          payload={qr.payload}
          simulated={qr.simulated}
          initialPayments={payments}
          initialUpdateFailed={paymentsFailed}
          allowTestPayment={isLocalCounterTestAllowed() && qr.simulated}
        />
      ) : (
        <QrUnavailable status={qr?.status} />
      )}
    </AppShell>
  );
}

function QrUnavailable({ status }: { status: string | undefined }) {
  const pending = status === "pending";
  return (
    <section
      aria-label="Código QR del mostrador"
      className="rounded-lg border border-border bg-surface p-4"
    >
      <Notice
        tone={pending ? "info" : "incident"}
        label={noticeLabel(status)}
        action={
          pending ? (
            <a
              href={ROUTES.counter}
              className={cn(
                buttonVariants({ variant: "outline", size: "md" }),
                "self-start",
              )}
            >
              Abrir de nuevo
            </a>
          ) : (
            <Link
              href={ROUTES.app}
              className={cn(
                buttonVariants({ variant: "outline", size: "md" }),
                "self-start",
              )}
            >
              Volver a Inicio
            </Link>
          )
        }
      >
        {noticeCopy(status)}
      </Notice>
    </section>
  );
}

function noticeLabel(status: string | undefined): string {
  if (status === "pending") return "Preparando el QR";
  if (status === "not_configured") return "QR no disponible";
  return "No pudimos confirmar el QR";
}

function noticeCopy(status: string | undefined): string {
  if (status === "pending") {
    return "Estamos pidiendo el código. Vuelve a abrir esta pantalla en un momento.";
  }
  if (status === "not_configured") {
    return "El cobro con QR no está disponible por ahora.";
  }
  if (status === "missing_account") {
    return "Este comercio no tiene una cuenta receptora. No se pidió un código.";
  }
  return "No sabemos si se creó el código del mostrador. No pediremos otro.";
}

function MostradorSkeleton() {
  return (
    <AppShell frame="workspace">
      <div className="flex flex-col gap-4" aria-hidden="true">
        <Skeleton className="h-12 w-full rounded-lg xl:hidden" />
        <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-start lg:gap-6">
          <div className="rounded-lg border border-border bg-surface p-4">
            <div className="flex flex-col items-center gap-4">
              <Skeleton className="size-60 shrink-0 rounded-lg md:size-72 lg:size-64 xl:size-88" />
              <div className="flex w-full flex-col gap-2">
                <Skeleton className="h-5 w-full" />
                <Skeleton className="h-5 w-4/5" />
                <Skeleton className="h-5 w-3/5" />
              </div>
            </div>
            <Skeleton className="mt-4 h-12 w-full rounded-button" />
          </div>
          <div className="flex flex-col gap-4">
            <div className="rounded-lg border border-border bg-surface p-4">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="mt-3 h-10 w-48" />
              <Skeleton className="mt-3 h-7 w-36 rounded-full" />
            </div>
            <Skeleton className="h-12 w-full rounded-button" />
            <Skeleton className="h-6 w-44" />
            <div className="rounded-lg border border-border bg-surface p-3">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="mt-2 h-14 w-full" />
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
