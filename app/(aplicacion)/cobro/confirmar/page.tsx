import type { Metadata } from "next";
import { Suspense } from "react";
import { ChargeTaskFrame } from "@/components/charge/charge-task-header";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmAmountScreen } from "@/components/charge/confirm-amount-screen";
import { isMockPeyAllowed } from "@/adapters/pey";
import { requireMerchantContext } from "@/modules/identity/guards";
import { ROUTES } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Confirmar importe",
  description: "Revisa el importe antes de generar el cobro.",
};

/**
 * P02 — Confirmación del importe. Sin barra inferior (UX §2).
 * `?centavos=15050` precarga un importe ya conocido (p. ej. de voz) y `?frase=`
 * muestra lo que se escuchó. Sin un importe válido, abre la captura manual
 * vacía. El valor lo lee la pantalla desde la URL actual: la ruta puede
 * quedar montada y no debe conservar el cobro anterior.
 */
export default function ConfirmarImportePage({
  searchParams,
}: {
  searchParams: Promise<{ centavos?: string; frase?: string }>;
}) {
  return (
    <ChargeTaskFrame
      backHref={ROUTES.app}
      backLabel="Volver a Inicio"
      switchBranchFrom={{ path: ROUTES.confirmAmount, search: searchParams }}
    >
      <Suspense fallback={<ConfirmSkeleton />}>
        <ConfirmContent />
      </Suspense>
    </ChargeTaskFrame>
  );
}

async function ConfirmContent() {
  // Autoriza la pantalla con la sesión real, no solo con el chequeo del proxy.
  await requireMerchantContext();
  return (
    <ConfirmAmountScreen
      pilotFixedCent={
        !isMockPeyAllowed({
          NEXT_PUBLIC_APP_ENV: process.env.NEXT_PUBLIC_APP_ENV,
          VERCEL_ENV: process.env.VERCEL_ENV,
        })
      }
    />
  );
}

function ConfirmSkeleton() {
  return (
    <div className="flex flex-col gap-5 pt-5" aria-hidden="true">
      <Skeleton className="h-44 rounded-xl" />
      <Skeleton className="h-14 rounded-button" />
    </div>
  );
}
