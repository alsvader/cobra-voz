import Link from "next/link";
import { ReceiptText } from "lucide-react";
import { TransactionRow } from "@/components/sales/transaction-row";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/utils";
import type { SaleOrigin } from "@/lib/routes";
import type { ChargeStatus } from "@/modules/charges/types";
import {
  salesListPath,
  type MonthCut,
  type MovementPeriod,
  type SalesScope,
} from "@/modules/sales/filter";
import type { MovementDto } from "@/modules/sales/types";

export type MovementHistoryProps = {
  initial: MovementDto[];
  from: SaleOrigin;
  /** P01 muestra un texto breve; P04, el estado vacío completo y las páginas. */
  variant: "recent" | "history";
  /** Estado elegido en Ventas. `null` es el historial completo. */
  status?: ChargeStatus | null;
  period?: MovementPeriod;
  cut?: MonthCut;
  scope?: SalesScope;
  page?: number;
  pageSize?: number;
  total?: number;
  manualPage?: number;
};

function emptyHistory(status: ChargeStatus | null, period: MovementPeriod) {
  const periodActive = period !== "todos";
  if (status && periodActive) {
    return {
      title: "No hay cobros en este estado para este periodo",
      description:
        "Prueba con otro estado o periodo. El total de hoy solo suma los pagos confirmados.",
    };
  }
  if (status) {
    return {
      title: "No hay cobros en este estado",
      description:
        "Prueba con otro estado. El total de hoy solo suma los pagos confirmados.",
    };
  }
  if (periodActive) {
    return {
      title: "No hay movimientos en este periodo",
      description:
        "Prueba con otro periodo. El total de hoy solo suma los pagos confirmados.",
    };
  }
  return {
    title: "Aún no tienes movimientos",
    description:
      "Cuando cobres, el historial aparecerá aquí. Solo los pagos confirmados suman al total.",
  };
}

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
 * Lista de movimientos. En Ventas cada página sustituye a la anterior;
 * Inicio solo muestra el recorte que ya llegó del servidor.
 */
export function MovementHistory({
  initial,
  from,
  variant,
  status = null,
  period = "todos",
  cut = "actual",
  scope,
  page = 1,
  pageSize = 10,
  total = initial.length,
  manualPage,
}: MovementHistoryProps) {
  if (initial.length === 0) {
    if (variant === "recent") {
      return (
        <p className="text-base text-muted-foreground">
          Aún no tienes movimientos.
        </p>
      );
    }
    const empty = emptyHistory(status, period);
    return (
      <EmptyState
        icon={ReceiptText}
        title={empty.title}
        description={empty.description}
      />
    );
  }

  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const showPager = variant === "history" && total > pageSize;
  const query = { status, period, cut, scope };

  return (
    <div className="flex flex-col gap-3">
      {variant === "history" ? (
        <div
          aria-hidden="true"
          className="hidden grid-cols-[1.1fr_1.1fr_1fr_1fr_1fr_1fr] gap-3 border-b border-border pb-3 pr-7 text-xs font-semibold text-muted-foreground xl:grid"
        >
          <span>Fecha y hora</span>
          <span>Referencia</span>
          <span>Canal</span>
          <span>Origen</span>
          <span>Importe</span>
          <span>Estado</span>
        </div>
      ) : null}
      <ul
        className={
          variant === "recent"
            ? "flex flex-col divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface md:rounded-none md:border-0 lg:gap-3 lg:divide-y-0 lg:overflow-visible xl:gap-0 xl:divide-y"
            : "divide-y divide-border"
        }
      >
        {initial.map((movement) => (
          <TransactionRow
            key={movement.id}
            movement={movement}
            from={from}
            salesQuery={
              variant === "history" && from === "ventas"
                ? { status, period, cut, scope, page, manualPage }
                : undefined
            }
            layout={variant === "recent" ? "card" : "row"}
          />
        ))}
      </ul>
      {showPager ? (
        <nav
          aria-label="Páginas"
          className="grid grid-cols-[1fr_auto_1fr] items-center gap-2"
        >
          <PageControl
            href={page > 1 ? salesListPath({ ...query, page: page - 1 }) : null}
          >
            Anterior
          </PageControl>
          <p className="text-center text-sm font-semibold text-foreground">
            Página {page} de {pageCount}
          </p>
          <PageControl
            href={
              page < pageCount
                ? salesListPath({ ...query, page: page + 1 })
                : null
            }
          >
            Siguiente
          </PageControl>
        </nav>
      ) : null}
    </div>
  );
}
