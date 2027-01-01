import Link from "next/link";
import { movementStatus } from "@/components/sales/movement-status";
import type { ChargeStatus } from "@/modules/charges/types";
import {
  MOVEMENT_FILTER_STATUSES,
  salesListPath,
  type MonthCut,
  type MovementPeriod,
} from "@/modules/sales/filter";
import { cn } from "@/lib/utils";

const OPTIONS = [null, ...MOVEMENT_FILTER_STATUSES] as const;

/**
 * Filtro de Ventas. Cada estado es un enlace: cambiarlo abre la lista desde
 * el principio y el servidor vuelve a consultar.
 */
export function MovementStatusFilter({
  status,
  period = "todos",
  cut = "actual",
  scope,
}: {
  status: ChargeStatus | null;
  period?: MovementPeriod;
  cut?: MonthCut;
  scope?: "sucursal" | "negocio";
}) {
  return (
    <details className="relative self-start">
      <summary className="flex min-h-11 cursor-pointer items-center rounded-md border border-border bg-surface px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
        Estado: {status ? movementStatus(status).label : "Todos"}
      </summary>
      <nav
        aria-label="Estado"
        className="absolute left-0 z-20 mt-1 flex w-56 max-w-[calc(100vw-3rem)] flex-col gap-1 rounded-lg border border-border bg-surface p-2 shadow-lg"
      >
        {OPTIONS.map((option) => {
          const selected = option === status;
          const label = option ? movementStatus(option).label : "Todos";
          return (
            <Link
              key={option ?? "todos"}
              href={salesListPath({ status: option, period, cut, scope })}
              aria-current={selected ? "page" : undefined}
              className={cn(
                "inline-flex h-11 items-center rounded-md border px-3 text-sm font-semibold",
                selected
                  ? "border-primary bg-secondary text-foreground"
                  : "border-border bg-surface text-foreground",
              )}
            >
              {label}
            </Link>
          );
        })}
      </nav>
    </details>
  );
}
