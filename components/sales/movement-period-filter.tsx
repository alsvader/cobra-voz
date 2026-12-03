import Link from "next/link";
import { cn } from "@/lib/utils";
import type { ChargeStatus } from "@/modules/charges/types";
import {
  monthCutChoices,
  MOVEMENT_PERIODS,
  periodLabel,
  salesListPath,
  type MonthCut,
  type MovementPeriod,
} from "@/modules/sales/filter";

const chip =
  "inline-flex h-11 items-center rounded-md border px-3 text-sm font-semibold";

/**
 * Periodo de Ventas. Mes abre el corte: este mes, el anterior y el previo.
 * Cambiar de periodo vuelve a la primera página y conserva el estado.
 */
export function MovementPeriodFilter({
  status,
  period,
  cut,
  timeZone,
  now,
  scope,
}: {
  status: ChargeStatus | null;
  period: MovementPeriod;
  cut: MonthCut;
  timeZone: string;
  now: Date;
  scope?: "sucursal" | "negocio";
}) {
  const cuts = monthCutChoices(timeZone, now);
  return (
    <div className="flex flex-col gap-2">
      <nav aria-label="Periodo" className="flex flex-wrap gap-2">
        {MOVEMENT_PERIODS.map((option) => {
          const selected = option === period;
          return (
            <Link
              key={option}
              href={salesListPath({ status, period: option, scope })}
              aria-current={selected ? "page" : undefined}
              className={cn(
                chip,
                selected
                  ? "border-primary bg-secondary text-foreground"
                  : "border-border bg-surface text-foreground",
              )}
            >
              {periodLabel(option)}
            </Link>
          );
        })}
      </nav>
      {period === "mes" ? (
        <nav aria-label="Mes" className="flex flex-wrap gap-2">
          {cuts.map((option) => {
            const selected = option.cut === cut;
            return (
              <Link
                key={option.cut}
                href={salesListPath({
                  status,
                  period: "mes",
                  cut: option.cut,
                  scope,
                })}
                aria-current={selected ? "page" : undefined}
                className={cn(
                  chip,
                  selected
                    ? "border-primary bg-secondary text-foreground"
                    : "border-border bg-surface text-foreground",
                )}
              >
                {option.label}
              </Link>
            );
          })}
        </nav>
      ) : null}
    </div>
  );
}
