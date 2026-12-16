import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { formatMxn } from "@/modules/charges/amount";
import { ROUTES } from "@/lib/routes";

function countLabel(count: number): string {
  if (count === 1) return "1 pago confirmado";
  return `${count} pagos confirmados`;
}

/**
 * Agregado de pagos conciliados del día comercial. $0.00 después de una
 * consulta exitosa significa que no hubo dinero recibido.
 */
export function ReceivedToday({
  totalCents,
  count,
}: {
  totalCents: number;
  count: number;
}) {
  return (
    <section
      aria-label="Cobros recibidos hoy"
      className="flex flex-col gap-4 rounded-lg bg-financial p-4 text-on-financial shadow-card min-[400px]:flex-row min-[400px]:items-end min-[400px]:justify-between md:flex-col lg:flex-row lg:items-end lg:justify-between"
    >
      <div className="min-w-0">
        <h2 className="text-sm font-semibold">Cobros recibidos hoy</h2>
        <p className="mt-1 flex flex-wrap items-baseline gap-2">
          <span className="text-amount font-bold tabular-nums">
            {formatMxn(totalCents)}
          </span>
          <span className="text-sm font-semibold">MXN</span>
        </p>
        <p className="text-sm">{countLabel(count)}</p>
      </div>
      <Link
        href={ROUTES.sales}
        className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-md border border-on-financial/50 px-4 text-sm font-semibold"
      >
        Ver ventas
        <ArrowRight aria-hidden="true" className="size-4" />
      </Link>
    </section>
  );
}
