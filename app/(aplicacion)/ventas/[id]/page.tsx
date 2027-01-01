import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SearchX } from "lucide-react";
import { getDb } from "@/adapters/db/client";
import { movementStatus } from "@/components/sales/movement-status";
import { AppShell } from "@/components/ui/app-shell";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/ui/status-badge";
import { chargePath, ROUTES, saleOrigin } from "@/lib/routes";
import { formatMxn } from "@/modules/charges/amount";
import { chargeIdSchema } from "@/modules/charges/schemas";
import { requireMerchantContext } from "@/modules/identity/guards";
import { salesReturnPath } from "@/modules/sales/filter";
import { movementPayerRows } from "@/modules/sales/presentation";
import { getMovementDetail } from "@/modules/sales/service";
import type { MovementDetail } from "@/modules/sales/types";

export const metadata: Metadata = {
  title: "Detalle de transacción",
  description: "Detalle de solo lectura de un movimiento.",
};

type Params = Promise<{ id: string }>;
type Search = Promise<{
  desde?: string;
  estado?: string;
  periodo?: string;
  corte?: string;
  pagina?: string;
  alcance?: string;
  abonosPagina?: string;
}>;

/**
 * A03 — Detalle. Solo lectura: no hay acción para marcar un pago. El origen
 * del «Volver» sale de `desde`: Inicio, Ventas, el cobro o el mostrador.
 */
export default function DetallePage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Search;
}) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <DetailContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function DetailContent({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Search;
}) {
  const { merchantId } = await requireMerchantContext();
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const parsed = chargeIdSchema.safeParse(id);
  const origin = saleOrigin(query.desde);
  const back =
    origin === "inicio"
      ? { href: ROUTES.app, label: "Volver a Inicio" }
      : origin === "cobro" && parsed.success
        ? { href: chargePath(parsed.data), label: "Volver al cobro" }
        : origin === "mostrador"
          ? { href: ROUTES.counter, label: "Volver al mostrador" }
          : { href: salesReturnPath(query), label: "Volver a Ventas" };

  const detail = parsed.success
    ? await getMovementDetail({ db: getDb() }, merchantId, parsed.data)
    : null;

  return (
    <AppShell
      frame="workspace"
      header={
        <PageHeader
          title="Detalle de transacción"
          backHref={back.href}
          backLabel={back.label}
        />
      }
    >
      {detail ? (
        <DetailBody detail={detail} />
      ) : (
        <EmptyState
          icon={SearchX}
          title="No encontramos ese movimiento"
          description="Puede que el enlace sea incorrecto. Vuelve a Ventas para continuar."
          action={
            <Link
              href={back.href}
              className={buttonVariants({ variant: "outline", size: "md" })}
            >
              {back.label}
            </Link>
          }
        />
      )}
    </AppShell>
  );
}

function DetailBody({ detail }: { detail: MovementDetail }) {
  const status = movementStatus(detail.status);
  const openAmount = detail.methodLabel === "QR de mostrador";
  const commercialAmount = detail.requestedCents;
  const amountRows: Array<[string, string]> = [];
  if (detail.sale) {
    amountRows.push([
      detail.sale.originLabel === "Menú"
        ? "Total del pedido"
        : "Total del carrito",
      formatMxn(detail.sale.totalCents),
    ]);
  }
  if (!openAmount) {
    amountRows.push(["Importe comercial", formatMxn(commercialAmount)]);
  }
  if (detail.receivedCents !== null) {
    amountRows.push(["Importe recibido", formatMxn(detail.receivedCents)]);
  }
  const operationRows: Array<[string, string]> = [
    ["Método", detail.methodLabel],
    ["Canal", detail.channelLabel ?? "No disponible"],
    ...(detail.sale
      ? ([
          ["Origen", detail.sale.originLabel],
          ["Sucursal", detail.sale.branchName],
        ] as Array<[string, string]>)
      : []),
    ["Referencia", detail.reference],
    ...movementPayerRows(detail),
    ["Fecha del cobro", detail.createdLabel],
  ];
  if (detail.paidLabel)
    operationRows.push(["Fecha del pago", detail.paidLabel]);
  if (detail.recordedLabel)
    operationRows.push(["Fecha de registro", detail.recordedLabel]);
  if (detail.sale?.qrWaitLabel)
    operationRows.push(["Hasta el QR", detail.sale.qrWaitLabel]);
  if (detail.sale)
    operationRows.push([
      "Correcciones del total",
      String(detail.sale.priceCorrections),
    ]);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 py-4">
      <div className="grid items-start gap-5 md:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-5">
          <section className="rounded-xl border border-border bg-surface p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-muted-foreground">
                  Referencia
                </p>
                <p className="mt-1 break-all text-lg font-bold">
                  {detail.reference}
                </p>
              </div>
              <StatusBadge tone={status.tone} label={status.label} />
            </div>
            <p className="mt-5 text-sm font-medium text-muted-foreground">
              {detail.receivedCents !== null
                ? "Importe recibido"
                : openAmount
                  ? "Importe abierto"
                  : "Importe comercial"}
            </p>
            <p
              className={`mt-1 break-words text-3xl font-bold tabular-nums ${detail.receivedCents !== null ? "text-status-success" : "text-foreground"}`}
            >
              {detail.receivedCents !== null
                ? formatMxn(detail.receivedCents)
                : openAmount
                  ? "Monto abierto"
                  : formatMxn(commercialAmount)}
            </p>
            <p className="mt-3 text-sm text-muted-foreground">
              {detail.explanation}
            </p>
          </section>
          {amountRows.length ? (
            <DetailRows title="Importes" rows={amountRows} />
          ) : null}
        </div>
        <div className="flex min-w-0 flex-col gap-5">
          <DetailRows title="Datos de la operación" rows={operationRows} />
          {detail.sale ? (
            <section className="rounded-xl border border-border bg-surface p-5">
              <h2 className="text-lg font-bold">Productos</h2>
              <ul className="mt-3 divide-y divide-border">
                {detail.sale.lines.map((line, index) => (
                  <li
                    key={`${line.name}-${index}`}
                    className="flex items-start justify-between gap-3 py-3"
                  >
                    <span className="min-w-0 break-words">
                      <span className="block font-semibold">{line.name}</span>
                      <span className="text-sm text-muted-foreground">
                        {line.quantity} × {formatMxn(line.unitPriceCents)}
                      </span>
                    </span>
                    <span className="shrink-0 font-semibold tabular-nums">
                      {formatMxn(line.lineTotalCents)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function DetailRows({
  title,
  rows,
}: {
  title: string;
  rows: Array<[string, string]>;
}) {
  return (
    <section className="rounded-xl border border-border bg-surface p-5">
      <h2 className="text-lg font-bold">{title}</h2>
      <dl className="mt-3 divide-y divide-border">
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="flex flex-wrap justify-between gap-x-4 gap-y-1 py-3"
          >
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="min-w-0 break-all text-sm font-semibold tabular-nums text-foreground">
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function DetailSkeleton() {
  return (
    <AppShell
      frame="workspace"
      header={
        <PageHeader
          title="Detalle de transacción"
          backHref={ROUTES.sales}
          backLabel="Volver a Ventas"
        />
      }
    >
      <div className="flex flex-col gap-5 py-4" aria-hidden="true">
        <Skeleton className="h-7 w-28 rounded-full" />
        <Skeleton className="h-16 rounded-lg" />
        <Skeleton className="h-48 rounded-lg" />
      </div>
    </AppShell>
  );
}
