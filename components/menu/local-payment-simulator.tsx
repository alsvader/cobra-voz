"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { orderPath } from "@/lib/routes";
import type { CatalogKind } from "@/modules/menu/labels";

type Step = "pending" | "confirmed" | "preparing" | "ready" | "delivered";
type Action = "pay" | "preparing" | "ready" | "delivered";
const nextStep = {
  confirmed: { action: "preparing", label: "Simular en preparación" },
  preparing: { action: "ready", label: "Simular listo para entregar" },
  ready: { action: "delivered", label: "Simular entregado" },
} as const;

export function LocalPaymentSimulator({
  token,
  paymentStatus,
  fulfillment,
  catalogKind,
  canPay,
}: {
  token: string;
  paymentStatus: string;
  fulfillment: Step;
  catalogKind: CatalogKind;
  canPay: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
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
    <div className="flex flex-col gap-4">
      <Notice tone="warning" label="Simulación local">
        No se realiza ningún pago real. Los estados generados son datos de
        prueba.
      </Notice>
      <p className="font-semibold">
        {paid
          ? "Pago de prueba confirmado"
          : canPay
            ? "Pago de prueba pendiente"
            : "Pago de prueba no disponible"}
      </p>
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
          variant="outline"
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
        <Notice tone="warning" label="No se completó la prueba">
          {error}
        </Notice>
      ) : null}
      <a
        href={orderPath(token)}
        className="inline-flex min-h-12 items-center justify-center rounded-button border border-border bg-surface px-4 text-base font-semibold"
      >
        Ver seguimiento del pedido
      </a>
    </div>
  );
}
