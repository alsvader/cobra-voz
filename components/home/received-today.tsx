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
      className="flex flex-col gap-4 rounded-lg bg-financial p-4 text-on-financial shadow-card min-[380px]:flex-row min-[380px]:items-center min-[380px]:justify-between min-[380px]:gap-2 md:min-h-56 md:flex-col md:items-stretch md:gap-4 md:p-6 lg:min-h-60 xl:flex-row xl:items-center xl:gap-6"
    >
      <div className="min-w-0">
        <h2 className="text-base font-bold md:text-xl lg:text-2xl">
          Cobros recibidos hoy
        </h2>
        <p className="mt-1 flex flex-wrap items-baseline gap-2">
          <span className="min-w-0 max-w-full break-words text-amount font-bold tabular-nums">
            {formatMxn(totalCents)}
          </span>
          <span className="text-sm font-semibold">MXN</span>
        </p>
        <p className="text-base md:text-lg lg:text-xl">{countLabel(count)}</p>
      </div>
      <Link
        href={ROUTES.sales}
        className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-md border border-on-financial px-4 text-base font-bold md:mt-auto md:w-full md:text-lg lg:text-xl xl:mt-0 xl:min-h-14 xl:w-fit"
      >
        Ver ventas
        <ArrowRight aria-hidden="true" className="hidden size-4 md:block" />
      </Link>
    </section>
  );
}
