import type { ComponentType } from "react";
import Link from "next/link";
import {
  CircleCheck,
  CircleMinus,
  Clock3,
  Hash,
  Landmark,
  LoaderCircle,
  QrCode,
  ShoppingCart,
  Smartphone,
  TriangleAlert,
} from "lucide-react";
import { AmountDisplay } from "@/components/charge/amount-display";
import { CopyReferenceButton } from "@/components/charge/copy-reference-button";
import { CoDiQrCard } from "@/components/charge/codi-qr-card";
import { PaymentLinkCard } from "@/components/charge/payment-link-card";
import { Button, buttonVariants } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { ROUTES, salePath } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { formatMxn } from "@/modules/charges/amount";
import type { ChargeDto } from "@/modules/charges/types";
import { requestedProviderCents } from "@/components/charge/provider-amount";

export type ChargeViewProps = {
  charge: ChargeDto;
  /** El cliente real de Pey pide un centavo. El simulador local no. */
  pilotFixedCent?: boolean;
  /** Tiempo restante según el servidor; `null` si no aplica. */
  remainingMs: number | null;
  /** `unavailable` = no pudimos consultar al servidor (no es un rechazo). */
  connection: "ok" | "unavailable";
  refreshing: boolean;
  closeError: string | null;
  onRefresh: () => void;
  onRequestClose: () => void;
};

/** «mm:ss» para el tiempo restante. */
export function formatRemaining(ms: number): string {
  const totalSeconds = Math.ceil(Math.max(0, ms) / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

/**
 * P03 — Cobro CoDi (UX §4). Una sola vista con variantes según el estado
 * PERSISTIDO en backend; nada aquí decide por sí solo que un pago ocurrió,
 * venció o se cerró. Sin barra inferior.
 */
export function ChargeView({
  charge,
  remainingMs,
  connection,
  refreshing,
  closeError,
  onRefresh,
  onRequestClose,
  pilotFixedCent = false,
}: ChargeViewProps) {
  const amount = formatMxn(charge.amountCents);
  const requested = requestedProviderCents(charge.amountCents, {
    pilotFixedCent,
    simulatedQr: charge.qr?.simulated,
    openAmount: charge.openAmount,
  });
  const heading = (
    <AmountDisplay
      cents={charge.amountCents}
      label="Importe a cobrar"
      className="gap-1 py-5"
    />
  );
  const referenceLine = (
    <p className="text-center text-base text-muted-foreground">
      Referencia{" "}
      <strong className="font-semibold tabular-nums text-foreground">
        {charge.reference}
      </strong>
    </p>
  );
  const goHome = (label: string) => (
    <Link
      href={ROUTES.app}
      className={buttonVariants({
        variant: label === "Nuevo cobro" ? "primary" : "outline",
        size: "lg",
      })}
    >
      {label}
    </Link>
  );
  const detail = (
    <Link
      href={salePath(charge.id, "cobro")}
      className={buttonVariants({ variant: "outline", size: "md" })}
    >
      Ver detalle
    </Link>
  );

  switch (charge.status) {
    case "created":
      return (
        <Stack>
          <Notice
            tone="info"
            label={
              charge.collectionMethod === "pn"
                ? "Enviando aviso"
                : charge.collectionMethod === "link"
                  ? "Creando enlace"
                  : "Generando QR"
            }
          >
            {charge.collectionMethod === "pn"
              ? "Estamos enviando el aviso. Todavía no hay nada que cobrar: no cierres esta pantalla."
              : charge.collectionMethod === "link"
                ? "Estamos creando el enlace. Todavía no hay nada que cobrar: no cierres esta pantalla."
                : "Estamos generando el código. Todavía no hay nada que cobrar: no cierres esta pantalla."}
          </Notice>
          {heading}
          {referenceLine}
          <div
            className="mx-auto flex aspect-square w-58 items-center justify-center rounded-lg border border-dashed border-border bg-surface text-muted-foreground min-[360px]:w-62"
            aria-hidden="true"
          >
            <LoaderCircle className="size-8 animate-spin motion-reduce:animate-none" />
          </div>
          <Unavailable connection={connection} />
        </Stack>
      );

    case "waiting_payment": {
      const qr = charge.qr;
      const instruction =
        charge.collectionMethod === "pn"
          ? `Le enviamos el cobro al celular${charge.phoneLast4 ? ` terminado en ${charge.phoneLast4}` : ""}. Tu cliente lo acepta en su app bancaria. Solo marcaremos «Pagado» cuando el banco lo confirme.`
          : charge.collectionMethod === "link"
            ? charge.paymentLink
              ? "Comparte este enlace con tu cliente. No lo abras en este celular: el pago se hace en el suyo. Solo marcaremos «Pagado» cuando el banco lo confirme."
              : "No encontramos el enlace de este cobro. No lo compartas; vuelve a Inicio y crea un cobro nuevo."
            : qr
              ? "Pídele a tu cliente que escanee el código con su app bancaria. Solo marcaremos «Pagado» cuando el banco lo confirme."
              : "No encontramos el código de este cobro. No cobres con él; vuelve a Inicio y crea un cobro nuevo.";
      const interrupted = connection === "unavailable";
      const missing =
        (charge.collectionMethod === "link" && !charge.paymentLink) ||
        (charge.collectionMethod === "qr" && !qr);
      const actions = (
        <div className="flex flex-col gap-3">
          <Button
            className="text-lg font-bold"
            onClick={onRefresh}
            disabled={refreshing}
          >
            {refreshing ? "Consultando…" : "Consultar estado"}
          </Button>
          <Button
            variant="outline"
            size="lg"
            className="text-lg font-bold"
            onClick={onRequestClose}
          >
            Cerrar cobro
          </Button>
        </div>
      );
      const closeNotice = (
        <>
          {closeError ? (
            <Notice tone="error" label="No se cerró el cobro">
              {closeError}
            </Notice>
          ) : null}
        </>
      );
      const instrument = (
        <>
          <AmountTable commercial={charge.amountCents} requested={requested} />
          {missing ? (
            <Notice tone="warning" label="Sin código para cobrar">
              {instruction}
            </Notice>
          ) : charge.collectionMethod === "link" && charge.paymentLink ? (
            <>
              <PaymentLinkCard url={charge.paymentLink.url} />
              <p className="text-base text-ink-600">{instruction}</p>
            </>
          ) : charge.collectionMethod === "pn" ? (
            <div className="flex items-start gap-3 rounded-lg border border-border bg-surface p-4">
              <Smartphone
                aria-hidden="true"
                className="size-8 shrink-0 text-primary"
                strokeWidth={1.5}
              />
              <p className="text-base text-foreground">{instruction}</p>
            </div>
          ) : qr ? (
            <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-surface p-4">
              <CoDiQrCard
                framed={false}
                className="md:[&_svg[role=img]]:w-80"
                payload={qr.payload}
                simulated={qr.simulated}
                label={`Código QR de CoDi. Importe solicitado ${formatMxn(requested ?? charge.amountCents)}. Importe comercial ${amount}.`}
              />
              <p className="text-center text-base text-ink-600">
                {instruction}
              </p>
            </div>
          ) : null}
        </>
      );
      return interrupted ? (
        <Stack>
          <StateCard
            icon={TriangleAlert}
            tone="warning"
            title="No pudimos verificar el pago"
            reference={charge.reference}
          >
            Consulta de nuevo cuando tengas conexión.
          </StateCard>
          {closeNotice}
          {actions}
          {instrument}
        </Stack>
      ) : (
        <Stack>
          <div
            role="status"
            aria-live="polite"
            className="flex items-center gap-3 rounded-lg border border-status-warning/20 bg-status-warning-soft px-4 py-3 text-status-warning"
          >
            <Clock3 aria-hidden="true" className="size-7 shrink-0" />
            <p className="text-xl font-bold">Esperando confirmación</p>
          </div>
          {instrument}
          <div className="flex items-center rounded-lg border border-border bg-surface">
            <div className="flex min-w-0 flex-[3] items-center gap-2.5 px-3 py-3 min-[400px]:gap-3 min-[400px]:px-4">
              <Hash
                aria-hidden="true"
                className="size-6 shrink-0 text-primary min-[400px]:size-7"
              />
              <p className="flex min-w-0 flex-col">
                <span className="text-sm text-ink-600">Referencia</span>
                <strong className="whitespace-nowrap text-base font-bold min-[400px]:text-lg tabular-nums text-foreground">
                  {charge.reference}
                </strong>
              </p>
            </div>
            {remainingMs !== null ? (
              <>
                <span aria-hidden="true" className="h-12 w-px bg-border" />
                <div className="flex min-w-0 flex-[2] items-center gap-2.5 px-3 py-3 min-[400px]:gap-3 min-[400px]:px-4">
                  <Clock3
                    aria-hidden="true"
                    className="size-6 shrink-0 text-primary min-[400px]:size-7"
                  />
                  <p role="timer" className="flex min-w-0 flex-col">
                    <span className="text-sm text-ink-600">
                      Tiempo restante
                    </span>{" "}
                    <strong className="text-base font-bold tabular-nums text-foreground min-[400px]:text-lg">
                      {remainingMs > 0
                        ? formatRemaining(remainingMs)
                        : "Verificando el vencimiento…"}
                    </strong>
                  </p>
                </div>
              </>
            ) : null}
          </div>
          {closeNotice}
          {actions}
        </Stack>
      );
    }

    case "paid":
      return (
        <Stack heading={false}>
          <div className="flex flex-col items-center gap-1 pt-2 text-center">
            <CircleCheck
              aria-hidden="true"
              className="size-20 text-status-success"
              strokeWidth={1.75}
            />
            <h1 className="mt-2 text-[2rem] font-bold leading-10 text-status-success">
              Pago confirmado
            </h1>
            {typeof charge.receivedCents === "number" ? (
              <>
                <p className="mt-3 text-lg text-ink-600">Importe recibido</p>
                <p className="flex flex-wrap items-baseline justify-center gap-x-2 text-amount-sm font-bold tabular-nums text-foreground min-[360px]:text-amount">
                  {formatMxn(charge.receivedCents)}
                  <span className="text-xl font-medium">MXN</span>
                </p>
              </>
            ) : (
              <p className="mt-3 text-base text-foreground">
                El banco confirmó el pago. Esta pantalla todavía no tiene el
                monto conciliado.
              </p>
            )}
          </div>
          <dl className="divide-y divide-border rounded-lg border border-border bg-surface">
            <ResultRow
              icon={ShoppingCart}
              label="Importe comercial"
              value={amount}
              strong
            />
            {requested !== null ? (
              <ResultRow
                icon={Landmark}
                label="Importe solicitado"
                value={formatMxn(requested)}
                strong
              />
            ) : null}
            <ResultRow
              icon={QrCode}
              label="Método"
              value={methodName(charge)}
            />
            <ResultRow
              icon={Hash}
              label="Referencia"
              value={charge.reference}
              strong
            />
          </dl>
          <div className="flex flex-col gap-3">
            <Link
              href={ROUTES.app}
              className={cn(
                buttonVariants({ variant: "primary", size: "lg" }),
                "text-lg font-bold",
              )}
            >
              Nuevo cobro
            </Link>
            <Link
              href={salePath(charge.id, "cobro")}
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "text-lg font-bold",
              )}
            >
              Ver detalle
            </Link>
          </div>
        </Stack>
      );

    case "expired":
      return (
        <Stack>
          <StateCard
            icon={Clock3}
            tone="closed"
            title="Código expirado"
            reference={charge.reference}
          >
            Este código ya no está vigente. La confirmación podría llegar
            después.
          </StateCard>
          <Unavailable connection={connection} />
          <div className="flex flex-col gap-3">
            <Button
              className="text-lg font-bold"
              onClick={onRefresh}
              disabled={refreshing}
            >
              {refreshing ? "Consultando…" : "Consultar estado"}
            </Button>
            <Link
              href={ROUTES.app}
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "text-lg font-bold",
              )}
            >
              Volver al inicio
            </Link>
          </div>
        </Stack>
      );

    case "locally_closed":
      return (
        <Stack>
          <StateCard
            icon={CircleMinus}
            tone="closed"
            title="Cobro cerrado"
            reference={charge.reference}
          >
            Solo se cerró en CobraVoz; no cancela un pago en el banco.
          </StateCard>
          <div className="flex flex-col gap-3">
            <Link
              href={ROUTES.app}
              className={cn(
                buttonVariants({ variant: "primary", size: "lg" }),
                "text-lg font-bold",
              )}
            >
              Volver a Inicio
            </Link>
            <Link
              href={salePath(charge.id, "cobro")}
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "text-lg font-bold",
              )}
            >
              Ver detalle
            </Link>
          </div>
        </Stack>
      );

    case "qr_uncertain":
      return (
        <Stack>
          <StateCard
            icon={TriangleAlert}
            tone="incident"
            title={uncertainLabel(charge)}
            reference={charge.reference}
          >
            {uncertainCopy(charge, amount)}
          </StateCard>
          <Link
            href={ROUTES.app}
            className={cn(
              buttonVariants({ variant: "primary", size: "lg" }),
              "text-lg font-bold",
            )}
          >
            Volver a Inicio
          </Link>
        </Stack>
      );

    case "incident":
      return (
        <Stack>
          <Notice tone="incident" label="Incidencia">
            Hay una situación sin resolver con este cobro. Guarda la referencia:
            no lo daremos por pagado hasta que el banco lo confirme.
          </Notice>
          {heading}
          {referenceLine}
          <div className="flex flex-col gap-3">
            {goHome("Volver a Inicio")}
            {detail}
          </div>
        </Stack>
      );
  }
}

function uncertainLabel(charge: ChargeDto): string {
  if (charge.collectionMethod === "link") {
    return charge.creationResult === "rejected"
      ? "No pudimos crear el enlace"
      : "No pudimos confirmar el enlace";
  }
  return charge.collectionMethod === "pn"
    ? "No pudimos confirmar el aviso"
    : "No pudimos confirmar el QR";
}

function uncertainCopy(charge: ChargeDto, amount: string): string {
  const tail =
    "Guarda la referencia. No se creó ningún cobro adicional y no repetiremos la solicitud por tu cuenta.";
  if (
    charge.collectionMethod === "link" &&
    charge.creationResult === "rejected"
  ) {
    return `No se aceptó crear el enlace de ${amount}. ${tail}`;
  }
  if (charge.collectionMethod === "link") {
    return `No sabemos si se creó el enlace de ${amount}. ${tail}`;
  }
  if (charge.collectionMethod === "pn") {
    return `No sabemos si se envió el aviso de ${amount}. ${tail}`;
  }
  return `No sabemos si se generó el código de ${amount}. ${tail}`;
}

function Stack({
  children,
  heading = true,
}: {
  children: React.ReactNode;
  /** `false` cuando la propia vista aporta el `h1` (resultado confirmado). */
  heading?: boolean;
}) {
  return (
    <div className="flex flex-col gap-5 pt-5">
      {heading ? (
        <h1 className="text-3xl font-bold text-foreground md:text-[2rem] md:leading-10">
          Cobro CoDi
        </h1>
      ) : null}
      {children}
    </div>
  );
}

function StateCard({
  icon: Icon,
  tone,
  title,
  reference,
  children,
}: {
  icon: ComponentType<{ className?: string; strokeWidth?: number }>;
  tone: "warning" | "closed" | "incident";
  title: string;
  reference: string;
  children: React.ReactNode;
}) {
  return (
    <section
      role="status"
      aria-live="polite"
      className="flex flex-col items-center rounded-lg border border-border bg-surface px-4 pt-6 text-center"
    >
      <Icon
        aria-hidden="true"
        className={cn(
          "size-16",
          tone === "warning" && "text-status-warning",
          tone === "closed" && "text-primary",
          tone === "incident" && "text-status-incident",
        )}
        strokeWidth={1.5}
      />
      <h2 className="mt-3 text-[1.75rem] font-bold leading-9 text-foreground">
        {title}
      </h2>
      <p className="mt-3 text-lg text-ink-600">{children}</p>
      <div className="mt-5 flex w-full items-center justify-between gap-3 border-t border-border py-3 text-left">
        <p className="flex min-w-0 flex-col">
          <span className="text-sm text-ink-600">Referencia</span>
          <strong className="text-lg font-bold tabular-nums text-foreground">
            {reference}
          </strong>
        </p>
        <CopyReferenceButton reference={reference} />
      </div>
    </section>
  );
}

function ResultRow({
  icon: Icon,
  label,
  value,
  strong = false,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div className="flex items-center gap-3 px-4 py-3.5">
      <Icon
        aria-hidden="true"
        className="hidden size-7 shrink-0 text-primary min-[360px]:block"
      />
      <dt className="min-w-min flex-1 text-base text-foreground min-[400px]:text-lg">
        {label}
      </dt>
      <dd
        className={cn(
          "shrink-0 whitespace-nowrap text-right tabular-nums text-foreground",
          strong
            ? "text-lg font-bold min-[400px]:text-xl"
            : "text-base min-[400px]:text-lg",
        )}
      >
        {value}
      </dd>
    </div>
  );
}

function AmountTable({
  commercial,
  requested,
}: {
  commercial: number;
  requested: number | null;
}) {
  return (
    <dl className="divide-y divide-border rounded-lg border border-border bg-surface">
      {requested !== null ? (
        <div className="flex items-baseline justify-between gap-3 px-4 py-3">
          <dt className="text-base text-foreground">Importe solicitado</dt>
          <dd className="flex items-baseline gap-1.5 text-xl font-bold tabular-nums text-foreground">
            {formatMxn(requested)}
            <span className="text-base font-medium">MXN</span>
          </dd>
        </div>
      ) : null}
      <div className="flex items-baseline justify-between gap-3 px-4 py-3">
        <dt className="text-base text-foreground">Importe comercial</dt>
        <dd className="text-xl font-bold tabular-nums text-foreground">
          {formatMxn(commercial)}
        </dd>
      </div>
    </dl>
  );
}

function methodName(charge: ChargeDto): string {
  if (charge.openAmount) return "QR de mostrador";
  if (charge.collectionMethod === "pn") return "CoDi · Notificación";
  if (charge.collectionMethod === "link") return "CoDi · Enlace";
  return "CoDi · QR";
}

function Unavailable({ connection }: { connection: "ok" | "unavailable" }) {
  if (connection === "ok") return null;
  return (
    <Notice tone="warning" label="Verificación no disponible">
      No pudimos consultar el estado del cobro. Eso no significa que el pago
      haya fallado; seguiremos intentando.
    </Notice>
  );
}
