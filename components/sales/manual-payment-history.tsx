import Link from "next/link";
import { HandCoins } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/utils";
import { formatMxn } from "@/modules/charges/amount";
import { chargeReference } from "@/modules/charges/reference";

export type ManualPaymentRow = {
  id: string;
  orderId: string;
  method: string;
  amountCents: number;
  createdAt: Date;
  origin?: string;
  branchName?: string;
  tenderedCents?: number | null;
  changeCents?: number | null;
  recordedBy?: string | null;
  lines?: Array<{ name: string; quantity: number; totalCents: number }>;
};

const METHOD_LABEL: Record<string, string> = {
  cash: "Efectivo",
  transfer: "Transferencia",
};

function PageControl({
  href,
  children,
}: {
  href: string | null;
  children: string;
}) {
  const className = cn(
    buttonVariants({ variant: "outline", size: "md" }),
    "px-3",
  );
  if (!href) {
    return (
      <span aria-disabled="true" className={className}>
        {children}
      </span>
    );
  }
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

/**
 * Abonos que el comercio registró a mano, del más reciente al más antiguo.
 * Pagina para que los abonos viejos sigan consultables después de los
 * primeros cincuenta.
 */
export function ManualPaymentHistory({
  payments,
  page,
  pageSize,
  total,
  hasNext,
  timeZone,
  pageHref,
}: {
  payments: ManualPaymentRow[];
  page: number;
  pageSize: number;
  /** Abonos totales del filtro; da el número real de páginas. */
  total: number;
  hasNext: boolean;
  timeZone: string;
  /** Enlace a la página pedida, conservando el resto de filtros de Ventas. */
  pageHref: (targetPage: number) => string;
}) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));

  return (
    <section aria-label="Abonos manuales" className="flex flex-col gap-3">
      <h2 className="text-base font-semibold text-foreground">
        Pagos manuales
      </h2>
      {payments.length === 0 ? (
        <EmptyState
          icon={HandCoins}
          title="No hay abonos en esta página"
          description="Vuelve a los abonos más recientes para seguir consultando el historial."
          action={
            <Link
              href={pageHref(1)}
              className={cn(buttonVariants({ variant: "outline", size: "md" }))}
            >
              Abonos más recientes
            </Link>
          }
        />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface">
          {payments.map((payment) => (
            <li
              key={payment.id}
              className="flex min-h-16 flex-wrap items-center gap-3 p-3"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-base font-bold text-foreground">
                  {chargeReference(payment.orderId)}
                </span>
                <span className="mt-1 block text-sm font-medium text-ink-500">
                  {payment.origin === "caja"
                    ? "Venta en caja"
                    : "Abono de pedido"}{" "}
                  · {METHOD_LABEL[payment.method] ?? payment.method} ·{" "}
                  {payment.branchName} ·{" "}
                  {payment.createdAt.toLocaleString("es-MX", { timeZone })}
                </span>
              </span>
              {payment.origin === "caja" && (
                <details className="w-full text-sm">
                  <summary className="cursor-pointer font-semibold">
                    Ver detalle
                  </summary>
                  <ul>
                    {(payment.lines ?? []).map((line, i) => (
                      <li key={i}>
                        {line.quantity} × {line.name} ·{" "}
                        {formatMxn(line.totalCents)}
                      </li>
                    ))}
                  </ul>
                  <p>
                    Recibido:{" "}
                    {payment.tenderedCents == null
                      ? "—"
                      : formatMxn(payment.tenderedCents)}
                  </p>
                  <p>
                    Cambio:{" "}
                    {payment.changeCents == null
                      ? "—"
                      : formatMxn(payment.changeCents)}
                  </p>
                  <p>Operador: {payment.recordedBy ?? "No disponible"}</p>
                </details>
              )}
              <span className="ml-auto shrink-0 text-lg font-bold tabular-nums text-foreground">
                {formatMxn(payment.amountCents)}
              </span>
            </li>
          ))}
        </ul>
      )}
      {page > 1 || hasNext ? (
        <nav
          aria-label="Páginas de abonos"
          className="grid grid-cols-[1fr_auto_1fr] items-center gap-2"
        >
          <PageControl href={page > 1 ? pageHref(page - 1) : null}>
            Abonos más recientes
          </PageControl>
          <p className="text-center text-sm font-semibold text-foreground">
            {`Página ${page} de ${pageCount}`}
          </p>
          <PageControl href={hasNext ? pageHref(page + 1) : null}>
            Abonos más antiguos
          </PageControl>
        </nav>
      ) : null}
      <p className="text-sm text-muted-foreground">
        Cada abono queda ligado a su pedido por la referencia. El historial no
        se borra: solo se pagina.
      </p>
    </section>
  );
}
