import type { Metadata } from "next";
import { Suspense } from "react";
import { getDb } from "@/adapters/db/client";
import { PeyNotConfiguredError, getPeyAdapter } from "@/adapters/pey";
import { BranchNameControl } from "@/components/merchant/branch-name-control";
import { MerchantNameControl } from "@/components/merchant/merchant-name-control";
import { CounterScreen } from "@/components/counter/counter-screen";
import { RefreshOnShow } from "@/components/sales/refresh-on-show";
import { AppShell } from "@/components/ui/app-shell";
import { Notice } from "@/components/ui/notice";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/lib/routes";
import { isLocalCounterTestAllowed } from "@/modules/counter/local-test";
import {
  ensureCounterQr,
  listCounterPayments,
} from "@/modules/counter/service";
import {
  findActiveBranchForUser,
  listBranchesForMerchant,
} from "@/modules/branches/service";
import { requireMerchantContext } from "@/modules/identity/guards";
import { listMerchantsForUser } from "@/modules/identity/merchant-access";
import { getMerchantProfile } from "@/modules/merchant/service";

export const metadata: Metadata = {
  title: "QR del mostrador",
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
  const [memberships, branchList] = await Promise.all([
    listMerchantsForUser(db, userId, { includeDisabled: true }),
    listBranchesForMerchant(db, merchantId, activeBranch.id, {
      includeDisabled: true,
    }),
  ]);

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

  const payments =
    qr?.status === "ready"
      ? await listCounterPayments(db, merchantId, undefined, activeBranch.id)
      : [];

  return (
    <AppShell
      header={
        <div className="print:hidden">
          <PageHeader
            title="QR del mostrador"
            backHref={ROUTES.app}
            backLabel="Volver a Inicio"
          />
        </div>
      }
    >
      <RefreshOnShow />
      <div className="pt-4">
        <MerchantNameControl
          name={profile?.name ?? "Tu comercio"}
          merchantCount={memberships.length}
          desde={ROUTES.counter}
        />
        <BranchNameControl
          name={activeBranch.name}
          branchCount={branchList.length}
          desde={ROUTES.counter}
        />
      </div>
      {qr?.status === "ready" ? (
        <CounterScreen
          key={activeBranch.id}
          branchId={activeBranch.id}
          merchantName={profile?.name ?? "Tu comercio"}
          payload={qr.payload}
          simulated={qr.simulated}
          initialPayments={payments}
          allowTestPayment={isLocalCounterTestAllowed() && qr.simulated}
        />
      ) : (
        <div className="py-4">
          <Notice
            tone={qr?.status === "pending" ? "info" : "incident"}
            label={noticeLabel(qr?.status)}
          >
            {noticeCopy(qr?.status)}
          </Notice>
        </div>
      )}
    </AppShell>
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
    <AppShell
      header={
        <PageHeader
          title="QR del mostrador"
          backHref={ROUTES.app}
          backLabel="Volver a Inicio"
        />
      }
    >
      <div className="flex flex-col items-center gap-4 py-6" aria-hidden="true">
        <Skeleton className="h-7 w-40" />
        <Skeleton className="size-62 rounded-lg" />
        <Skeleton className="h-24 w-full" />
      </div>
    </AppShell>
  );
}
