"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { CircleCheck, Printer, Volume2 } from "lucide-react";
import {
  announceVerifiedPayment,
  isPaymentSpeechPrimed,
  primePaymentSpeech,
  subscribePaymentSpeechPrimed,
} from "@/adapters/speech/announce";
import { ChargeAlert } from "@/components/charge/charge-alert";
import { CoDiQrCard } from "@/components/charge/codi-qr-card";
import { CounterPaymentRow } from "@/components/counter/counter-payment-row";
import {
  CounterPrintFooter,
  CounterPrintHeader,
} from "@/components/counter/counter-print-poster";
import { CounterPaySteps } from "@/components/counter/pay-steps";
import {
  CounterPaymentToaster,
  showCounterPaymentToast,
} from "@/components/counter/payment-toast";
import { AllSalesLink } from "@/components/sales/all-sales-link";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ROUTES } from "@/lib/routes";
import { formatMxn } from "@/modules/charges/amount";
import { COUNTER_TEST_QR_NOTICE } from "@/modules/counter/poster-copy";
import {
  COUNTER_RECENT_LIMIT,
  COUNTER_TEST_PAYMENT_CENTS,
  type CounterPaymentDto,
} from "@/modules/counter/types";

const POLL_MS = 5_000;
const HIGHLIGHT_MS = 2_600;
const SOUND_STORAGE_KEY = "cobravoz:counter-sound-activated";

function soundWasActivated(): boolean {
  try {
    return sessionStorage.getItem(SOUND_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function rememberSoundActivated(): void {
  try {
    sessionStorage.setItem(SOUND_STORAGE_KEY, "1");
  } catch {
    // En modo privado el estado no se guarda; la sesión actual ya quedó activa.
  }
}

const soundListeners = new Set<() => void>();

function soundIsActive(): boolean {
  return isPaymentSpeechPrimed() || soundWasActivated();
}

function subscribeSound(listener: () => void): () => void {
  soundListeners.add(listener);
  const unsubscribeSpeech = subscribePaymentSpeechPrimed(listener);
  return () => {
    soundListeners.delete(listener);
    unsubscribeSpeech();
  };
}

function serverSoundIsActive(): boolean {
  return false;
}

function activateCounterSound(): void {
  primePaymentSpeech();
  rememberSoundActivated();
  for (const listener of soundListeners) listener();
}

export type CounterScreenProps = {
  branchId: string;
  merchantName: string;
  payload: string;
  simulated: boolean;
  initialPayments: CounterPaymentDto[];
  /** La primera lectura de la lista falló; no se afirma que no haya pagos. */
  initialUpdateFailed?: boolean;
  /** Botón de pago de prueba. El servidor solo lo enciende en local. */
  allowTestPayment?: boolean;
};

/**
 * QR fijo, los pasos para pagarlo y los cobros que van llegando. El cartel
 * utiliza el mismo código que ve el comercio en pantalla.
 */
export function CounterScreen({
  branchId,
  merchantName,
  payload,
  simulated,
  initialPayments,
  initialUpdateFailed = false,
  allowTestPayment = false,
}: CounterScreenProps) {
  const [payments, setPayments] = useState(initialPayments);
  const visiblePayments = payments.slice(0, COUNTER_RECENT_LIMIT);
  const [testing, setTesting] = useState(false);
  const [testError, setTestError] = useState<string | null>(null);
  const [updateError, setUpdateError] = useState(initialUpdateFailed);
  const [highlight, setHighlight] = useState(false);
  const seen = useRef(new Set(initialPayments.map((payment) => payment.id)));
  const seeded = useRef(!initialUpdateFailed);

  const announcements = useRef(Promise.resolve());
  const soundActive = useSyncExternalStore(
    subscribeSound,
    soundIsActive,
    serverSoundIsActive,
  );
  const mounted = useRef(true);
  const highlightTimer = useRef<number | null>(null);
  const [branchChanged, setBranchChanged] = useState(false);
  const query = new URLSearchParams({ branchId }).toString();

  function activateAudio() {
    activateCounterSound();
  }

  const syncPayments = useCallback(async () => {
    let response: Response;
    try {
      response = await fetch(`/api/counter-qr/payments?${query}`, {
        cache: "no-store",
      });
    } catch {
      if (mounted.current) setUpdateError(true);
      return;
    }
    if (!mounted.current) return;
    if (response.status === 409) {
      setBranchChanged(true);
      return;
    }
    if (!response.ok) {
      setUpdateError(true);
      return;
    }
    let body: { payments?: CounterPaymentDto[] };
    try {
      body = (await response.json()) as { payments?: CounterPaymentDto[] };
    } catch {
      if (mounted.current) setUpdateError(true);
      return;
    }
    if (!mounted.current) return;
    setUpdateError(false);
    setBranchChanged(false);
    const next = Array.isArray(body.payments) ? body.payments : [];
    if (!seeded.current) {
      for (const payment of next) seen.current.add(payment.id);
      seeded.current = true;
      setPayments(next);
      return;
    }
    const fresh = next.filter((payment) => !seen.current.has(payment.id));
    if (fresh.length === 0) return;
    for (const payment of fresh) seen.current.add(payment.id);
    setPayments(next);
    setHighlight(true);
    if (highlightTimer.current !== null) {
      window.clearTimeout(highlightTimer.current);
    }
    highlightTimer.current = window.setTimeout(() => {
      if (mounted.current) setHighlight(false);
    }, HIGHLIGHT_MS);
    for (const payment of fresh.reverse()) {
      showCounterPaymentToast(payment);
      if (!soundIsActive()) continue;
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
      if (highlightTimer.current !== null) {
        window.clearTimeout(highlightTimer.current);
      }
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
      <div className="flex flex-col gap-4">
        <ChargeAlert tone="warning" title="La sucursal activa cambió">
          Vuelve a abrir el mostrador para ver su QR y sus pagos.
        </ChargeAlert>
        <a
          href={ROUTES.counter}
          className={cn(
            buttonVariants({ variant: "primary", size: "md" }),
            "w-full",
          )}
        >
          Abrir de nuevo
        </a>
      </div>
    );
  }

  const latest = visiblePayments[0] ?? null;
  const hasKnownPayments = visiblePayments.length > 0;
  const emptyCopy = updateError ? "No se pudo actualizar" : "Aún no hay pagos";

  return (
    <>
      <CounterPaymentToaster />
      <div className="flex flex-col gap-3 md:gap-4">
        {updateError ? (
          <ChargeAlert tone="warning" title="No se pudo actualizar">
            {hasKnownPayments
              ? "Seguimos mostrando el último pago confirmado. Lo intentaremos de nuevo."
              : "No sabemos si hay pagos nuevos. Lo intentaremos de nuevo."}
          </ChargeAlert>
        ) : null}
        <div className="flex flex-col gap-3 md:gap-4 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-start lg:gap-6">
          <section
            aria-label="Código QR del mostrador"
            className="counter-print-poster flex flex-col rounded-lg border border-border bg-surface p-4 md:p-5 xl:p-6"
          >
            <h2 className="hidden text-2xl font-bold text-foreground xl:mb-5 xl:block xl:text-3xl print:hidden">
              Cobra en mostrador
            </h2>
            <CounterPrintHeader merchantName={merchantName} />
            <div className="flex flex-col items-center gap-3 print:contents">
              <div className="counter-print-scan flex flex-col items-center gap-2">
                <div className="counter-print-qr-frame shrink-0">
                  <CoDiQrCard
                    payload={payload}
                    simulated={simulated}
                    showSimulatedBadge={false}
                    label="Código QR del mostrador. El cliente escribe el importe en su aplicación bancaria."
                    className="[&_svg[role=img]]:w-58 min-[360px]:[&_svg[role=img]]:w-60 md:[&_svg[role=img]]:w-88 lg:[&_svg[role=img]]:w-80 xl:[&_svg[role=img]]:w-88"
                  />
                </div>
                {simulated ? (
                  <p className="counter-print-test-notice text-center text-xs leading-4 text-ink-500">
                    {COUNTER_TEST_QR_NOTICE}
                  </p>
                ) : null}
              </div>
              <CounterPaySteps className="print:hidden" />
            </div>
            <CounterPrintFooter />
            <Button
              type="button"
              variant="outline"
              size="md"
              className="mt-3 w-full border-primary text-lg font-bold text-primary hover:bg-primary-soft print:hidden"
              onClick={() => {
                if (CSS.supports("-webkit-touch-callout", "none")) {
                  // El visor del sistema requiere navegar al PDF como documento.
                  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
                  window.location.assign(`/api/counter-qr/poster?${query}`);
                } else {
                  window.print();
                }
              }}
            >
              <Printer aria-hidden="true" />
              Imprimir QR
            </Button>
          </section>

          <div className="flex flex-col gap-4 print:hidden">
            <LatestPayment
              payment={latest}
              updateError={updateError}
              highlight={highlight}
            />
            <Button
              type="button"
              variant={soundActive ? "outline" : "primary"}
              size="md"
              className={cn(
                "w-full text-lg font-bold",
                soundActive &&
                  "border border-border bg-disabled text-disabled-foreground disabled:opacity-100",
              )}
              disabled={soundActive}
              onClick={activateAudio}
            >
              <Volume2 aria-hidden="true" />
              {soundActive ? "Sonido activado" : "Activar sonido"}
            </Button>
            {allowTestPayment ? (
              <div className="flex flex-col items-start gap-2 print:hidden">
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  className="h-11 text-sm font-semibold"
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
            <section
              aria-label="Pagos recientes"
              className="flex flex-col gap-3"
            >
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-xl font-bold text-foreground">
                  Pagos recientes
                </h2>
                {visiblePayments.length > 0 ? <AllSalesLink /> : null}
              </div>
              {visiblePayments.length === 0 ? (
                <p className="rounded-lg border border-border bg-surface px-4 py-5 text-center text-base text-ink-600">
                  {emptyCopy}
                </p>
              ) : (
                <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface">
                  {visiblePayments.map((payment) => (
                    <CounterPaymentRow key={payment.id} payment={payment} />
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      </div>
    </>
  );
}

function LatestPayment({
  payment,
  updateError,
  highlight,
}: {
  payment: CounterPaymentDto | null;
  updateError: boolean;
  highlight: boolean;
}) {
  return (
    <section
      aria-label="Último pago recibido"
      className={cn(
        "flex flex-col gap-2 rounded-lg border border-transparent bg-financial p-4 text-on-financial transition-colors duration-300 motion-reduce:transition-none md:p-5 xl:p-6",
        highlight && "ring-2 ring-status-confirmed-soft",
      )}
    >
      <h2 className="text-lg font-bold text-on-financial">
        Último pago recibido
      </h2>
      {payment ? (
        <>
          <p className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-amount font-bold tabular-nums text-on-financial">
              {formatMxn(payment.amountCents)}
            </span>
            <span className="text-base font-semibold text-on-financial">
              MXN
            </span>
          </p>
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            <span className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-status-confirmed-soft px-3 text-sm font-bold text-status-confirmed min-[360px]:text-base">
              <CircleCheck aria-hidden="true" className="size-5" />
              Pago confirmado
            </span>
            <p className="text-base text-on-financial">
              {payment.occurredLabel}
            </p>
          </div>
        </>
      ) : (
        <p className="text-base text-on-financial">
          {updateError ? "No se pudo actualizar" : "Aún no hay pagos"}
        </p>
      )}
    </section>
  );
}
