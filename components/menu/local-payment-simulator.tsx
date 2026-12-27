"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Clock3, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { orderPath } from "@/lib/routes";
import { formatMxn } from "@/modules/charges/amount";
import type { CatalogKind } from "@/modules/menu/labels";

type Step = "pending" | "confirmed" | "preparing" | "ready" | "delivered";
type Action = "pay" | "preparing" | "ready" | "delivered";
const nextStep = {
  confirmed: { action: "preparing", label: "Simular en preparación" },
  preparing: { action: "ready", label: "Simular listo para entregar" },
  ready: { action: "delivered", label: "Simular entregado" },
} as const;
const fulfillmentLabels: Record<Step, string> = {
  pending: "Pendiente",
  confirmed: "Confirmado",
  preparing: "En preparación",
  ready: "Listo para entregar",
  delivered: "Entregado",
};

export function LocalPaymentSimulator({
  token,
  merchantName,
  branchName,
  logoUrl,
  reference,
  totalCents,
  paymentStatus,
  fulfillment,
  catalogKind,
  canPay,
}: {
  token: string;
  merchantName: string;
  branchName: string;
  logoUrl?: string | null;
  reference: string | null;
  totalCents: number;
  paymentStatus: string;
  fulfillment: Step;
  catalogKind: CatalogKind;
  canPay: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [logoFailed, setLogoFailed] = useState(false);
  const paid = paymentStatus === "paid";
  const next =
    fulfillment in nextStep
      ? nextStep[fulfillment as keyof typeof nextStep]
      : null;
  async function perform(action: Action) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(
        `/api/pedido/${encodeURIComponent(token)}/simulador`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action }),
        },
      );
      if (!response.ok) {
        setError(
          "No se pudo aplicar la simulación. Revisa el estado y vuelve a intentarlo.",
        );
        return;
      }
      router.refresh();
    } catch {
      setError("No se pudo conectar con el simulador local.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex min-h-full flex-col bg-[#f8f5ef] text-[#173b38]">
      <header className="bg-[#062d2b] text-white">
        <div className="mx-auto flex min-h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {logoUrl && !logoFailed ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoUrl}
              alt={`Logo de ${merchantName}`}
              onError={() => setLogoFailed(true)}
              className="max-h-12 max-w-36 object-contain object-left"
            />
          ) : (
            <span className="min-w-0 truncate text-lg font-bold">
              {merchantName}
            </span>
          )}
          <span className="flex shrink-0 items-center gap-2 text-sm font-semibold">
            <MapPin aria-hidden="true" className="size-4" />
            {branchName}
          </span>
        </div>
      </header>
      <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-5 px-4 py-5 sm:px-6 lg:px-8">
        <a
          href={orderPath(token)}
          className="inline-flex min-h-11 items-center gap-2 self-start rounded-md text-sm font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <ArrowLeft aria-hidden="true" className="size-5" /> Volver al
          seguimiento
        </a>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold sm:text-[28px]">
            Simulador de pago
          </h1>
          <span className="rounded-full bg-[#e2eee9] px-3 py-1 text-xs font-bold text-[#175d50]">
            Prueba local
          </span>
        </div>
        <p className="-mt-3 text-sm text-ink-500">
          {reference ? `Pedido ${reference}` : "Pedido de prueba"}
        </p>
        <Notice tone="warning" label="Simulación local">
          No se realiza ningún pago real. Los estados generados son datos de
          prueba.
        </Notice>
        <div className="grid items-start gap-5 lg:grid-cols-2 lg:gap-6">
          <section
            aria-labelledby="resumen-simulador"
            className="rounded-xl border border-[#ddd7ce] bg-white p-5 sm:p-6"
          >
            <h2 id="resumen-simulador" className="text-lg font-bold">
              Resumen del pedido
            </h2>
            <dl className="mt-5 flex flex-col gap-4 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-ink-500">Negocio</dt>
                <dd className="text-right font-semibold">{merchantName}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-500">Sucursal</dt>
                <dd className="text-right font-semibold">{branchName}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 border-t border-[#ddd7ce] pt-4">
                <dt className="font-semibold">Total de prueba</dt>
                <dd className="text-xl font-bold tabular-nums">
                  {formatMxn(totalCents)} MXN
                </dd>
              </div>
            </dl>
          </section>
          <section
            aria-labelledby="estado-simulador"
            className="flex flex-col gap-4 rounded-xl border border-[#ddd7ce] bg-white p-5 sm:p-6"
          >
            <h2 id="estado-simulador" className="text-lg font-bold">
              Estado de la simulación
            </h2>
            <p className="flex items-center gap-2 font-semibold">
              {paid ? (
                <CheckCircle2
                  aria-hidden="true"
                  className="size-5 text-[#175d35]"
                />
              ) : (
                <Clock3 aria-hidden="true" className="size-5 text-[#805100]" />
              )}
              {paid
                ? "Pago de prueba confirmado"
                : canPay
                  ? "Pago de prueba pendiente"
                  : "Pago de prueba no disponible"}
            </p>
            {paid && catalogKind === "menu" ? (
              <p className="text-sm text-ink-500">
                Estado del pedido:{" "}
                <strong className="text-[#173b38]">
                  {fulfillmentLabels[fulfillment]}
                </strong>
              </p>
            ) : null}
            {canPay ? (
              <Button
                type="button"
                disabled={busy}
                onClick={() => void perform("pay")}
              >
                {busy ? "Aplicando…" : "Simular pago"}
              </Button>
            ) : null}
            {paid && catalogKind === "menu" && next ? (
              <Button
                type="button"
                size="md"
                disabled={busy}
                onClick={() => void perform(next.action)}
              >
                {busy ? "Aplicando…" : next.label}
              </Button>
            ) : null}
            {paid && catalogKind === "menu" && fulfillment === "delivered" ? (
              <p className="text-sm text-ink-500">
                El pedido de prueba está entregado.
              </p>
            ) : null}
            {error ? (
              <Notice tone="error" label="No se completó la prueba">
                {error}
              </Notice>
            ) : null}
          </section>
        </div>
        <p className="mt-auto pt-5 text-center text-sm text-ink-500">
          Powered by <strong className="text-foreground">CobraVoz</strong>
        </p>
      </div>
    </div>
  );
}
