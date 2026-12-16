"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  announceVerifiedPayment,
  primePaymentSpeech,
} from "@/adapters/speech/announce";
import {
  COUNTER_PAYMENT_METHOD,
  CounterPaymentToaster,
  showCounterPaymentToast,
} from "@/components/counter/payment-toast";
import { CounterPaySteps } from "@/components/counter/pay-steps";
import { CoDiQrCard } from "@/components/charge/codi-qr-card";
import { AllSalesLink } from "@/components/sales/all-sales-link";
import { TransactionRow } from "@/components/sales/transaction-row";
import { Button } from "@/components/ui/button";
import { Printer, Volume2 } from "lucide-react";
import { formatMxn } from "@/modules/charges/amount";
import {
  COUNTER_RECENT_LIMIT,
  COUNTER_TEST_PAYMENT_CENTS,
  type CounterPaymentDto,
} from "@/modules/counter/types";
import type { MovementDto } from "@/modules/sales/types";

const POLL_MS = 5_000;

function counterMovement(payment: CounterPaymentDto): MovementDto {
  return {
    id: payment.id,
    reference: payment.reference,
    status: "paid",
    amountCents: payment.amountCents,
    methodLabel: COUNTER_PAYMENT_METHOD,
    occurredAt: payment.occurredAt,
    occurredLabel: payment.occurredLabel,
  };
}

export type CounterScreenProps = {
  branchId: string;
  merchantName: string;
  payload: string;
  simulated: boolean;
  initialPayments: CounterPaymentDto[];
  /** Botón de pago de prueba. El servidor solo lo enciende en local. */
  allowTestPayment?: boolean;
};

/**
 * QR fijo, los pasos para pagarlo y los cobros que van llegando. Imprimir
 * deja en la hoja el nombre, el código y los pasos.
 */
export function CounterScreen({
  branchId,
  merchantName,
  payload,
  simulated,
  initialPayments,
  allowTestPayment = false,
}: CounterScreenProps) {
  const [payments, setPayments] = useState(initialPayments);
  const visiblePayments = payments.slice(0, COUNTER_RECENT_LIMIT);
  const [testing, setTesting] = useState(false);
  const [testError, setTestError] = useState<string | null>(null);
  const seen = useRef(new Set(initialPayments.map((payment) => payment.id)));

  const announcements = useRef(Promise.resolve());
  const audioEnabled = useRef(false);
  const [soundActive, setSoundActive] = useState(false);
  const mounted = useRef(true);
  const [branchChanged, setBranchChanged] = useState(false);
  const query = new URLSearchParams({ branchId }).toString();

  function activateAudio() {
    primePaymentSpeech();
    audioEnabled.current = true;
    setSoundActive(true);
  }

  const syncPayments = useCallback(async () => {
    let response: Response;
    try {
      response = await fetch(`/api/counter-qr/payments?${query}`, {
        cache: "no-store",
      });
    } catch {
      return;
    }
    if (!mounted.current) return;
    if (response.status === 409) {
      setBranchChanged(true);
      return;
    }
    if (!response.ok) return;
    const body = (await response.json()) as { payments?: CounterPaymentDto[] };
    if (!mounted.current) return;
    setBranchChanged(false);
    const next = Array.isArray(body.payments) ? body.payments : [];
    const fresh = next.filter((payment) => !seen.current.has(payment.id));
    if (fresh.length === 0) return;
    for (const payment of fresh) seen.current.add(payment.id);
    setPayments(next);
    for (const payment of fresh.reverse()) {
      showCounterPaymentToast(payment);
      if (!audioEnabled.current) continue;
      announcements.current = announcements.current
        .then(async () => {
          if (mounted.current) {
            await announceVerifiedPayment(payment, { queueSpeech: true });
          }
        })
        .catch(() => undefined);
    }
  }, [query]);

  useEffect(() => {
    mounted.current = true;
    let stopped = false;

    async function tick() {
      if (stopped || document.hidden) return;
      await syncPayments();
    }

    const timer = window.setInterval(() => void tick(), POLL_MS);
    const onShow = () => {
      if (!document.hidden) void tick();
    };
    document.addEventListener("visibilitychange", onShow);
    return () => {
      stopped = true;
      mounted.current = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onShow);
    };
  }, [syncPayments]);

  async function onTestPayment() {
    activateAudio();
    setTesting(true);
    setTestError(null);
    try {
      const response = await fetch(`/api/counter-qr/test-payment?${query}`, {
        method: "POST",
        cache: "no-store",
      });
      if (!response.ok) {
        setTestError("No se pudo registrar el pago de prueba.");
        return;
      }
      await syncPayments();
    } catch {
      setTestError("No se pudo registrar el pago de prueba.");
    } finally {
      setTesting(false);
    }
  }

  if (branchChanged) {
    return (
      <p role="alert" className="py-4 text-status-error">
        La sucursal activa cambió. Vuelve a abrir el mostrador para ver su QR y
        sus pagos.
      </p>
    );
  }

  const latest = visiblePayments[0] ?? null;

  return (
    <>
      <CounterPaymentToaster />
      <div className="grid gap-6 md:grid-cols-2 md:items-start">
      <section className="flex flex-col items-center gap-4 rounded-lg border border-border bg-surface p-4">
        <h2 className="self-start text-lg font-semibold text-foreground">
          Cobra en mostrador
        </h2>
        <p className="self-start text-base text-ink-500">{merchantName}</p>
        <div className="print:[&_svg]:!w-72">
          <CoDiQrCard
            payload={payload}
            simulated={simulated}
            label="Código QR del mostrador. El cliente escribe el importe en su aplicación bancaria."
          />
        </div>
        <CounterPaySteps />
        <Button
          type="button"
          variant="outline"
          size="md"
          className="print:hidden"
          onClick={() => window.print()}
        >
          <Printer aria-hidden="true" />
          Imprimir QR
        </Button>
      </section>

      <div className="flex flex-col gap-4 print:hidden">
        <LatestPayment payment={latest} />
        <Button
          type="button"
          variant={soundActive ? "outline" : "primary"}
          className={
            soundActive
              ? "disabled:bg-[#E2E8E5] disabled:text-ink-500 disabled:opacity-100"
              : undefined
          }
          disabled={soundActive}
          onClick={activateAudio}
        >
          <Volume2 aria-hidden="true" />
          {soundActive ? "Sonido activado" : "Activar sonido"}
        </Button>
        <section aria-label="Pagos recientes" className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-foreground">
              Pagos recientes
            </h2>
            {visiblePayments.length > 0 ? <AllSalesLink /> : null}
          </div>
          {allowTestPayment ? (
            <div className="flex flex-col items-start gap-2">
              <Button
                type="button"
                variant="secondary"
                size="md"
                disabled={testing}
                onClick={() => void onTestPayment()}
              >
                {testing
                  ? "Registrando el pago de prueba…"
                  : `Simular un pago de ${formatMxn(COUNTER_TEST_PAYMENT_CENTS)}`}
              </Button>
              {testError ? (
                <p role="alert" className="text-sm text-status-error">
                  {testError}
                </p>
              ) : null}
            </div>
          ) : null}
          {visiblePayments.length === 0 ? (
            <p className="text-base text-muted-foreground">Aún no hay pagos</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {visiblePayments.map((payment) => (
                <TransactionRow
                  key={payment.id}
                  movement={counterMovement(payment)}
                  from="mostrador"
                  layout="card"
                />
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
    </>
  );
}

function LatestPayment({ payment }: { payment: CounterPaymentDto | null }) {
  return (
    <section
      aria-label="Último pago recibido"
      className="flex flex-col gap-2 rounded-lg border border-border bg-surface p-4 md:border-transparent md:bg-financial md:text-on-financial"
    >
      <h2 className="text-sm font-semibold">Último pago recibido</h2>
      {payment ? (
        <>
          <p className="flex flex-wrap items-baseline gap-2">
            <span className="text-amount font-bold tabular-nums">
              {formatMxn(payment.amountCents)}
            </span>
            <span className="text-sm font-semibold">MXN</span>
          </p>
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-semibold">Pago confirmado</p>
            <p className="text-sm">{payment.occurredLabel}</p>
          </div>
        </>
      ) : (
        <p className="text-base">Aún no hay pagos</p>
      )}
    </section>
  );
}
