import Link from "next/link";
import { ChevronRight, QrCode, Store } from "lucide-react";
import { CashRegisterIcon } from "@/components/shell/cash-register-icon";
import { StatusBadge } from "@/components/ui/status-badge";
import { chargePath, salePath, type SaleOrigin } from "@/lib/routes";
import { formatMxn } from "@/modules/charges/amount";
import type { ChargeStatus } from "@/modules/charges/types";
import type { MovementDto } from "@/modules/sales/types";
import { movementStatus } from "./movement-status";

/** En Inicio estos estados abren el estatus del cobro, no el detalle. */
const OPEN_ON_HOME: readonly ChargeStatus[] = ["created", "waiting_payment"];

/**
 * En Inicio, un cobro que todavía puede recibir el pago abre el estatus
 * (`/cobro/[id]`). Ventas y el resto de estados siguen al detalle de solo
 * lectura.
 */
function movementHref(movement: MovementDto, from: SaleOrigin): string {
  if (from === "inicio" && OPEN_ON_HOME.includes(movement.status)) {
    return chargePath(movement.id);
  }
  return salePath(movement.id, from);
}

function movementTitle(movement: MovementDto): string {
  return movement.methodLabel ?? "Cobro";
}

export function TransactionRow({
  movement,
  from,
  layout = "row",
}: {
  movement: MovementDto;
  from: SaleOrigin;
  /** `card` es la actividad de Inicio. El importe es el del cobro, no el recibido. */
  layout?: "row" | "card";
}) {
  const status = movementStatus(movement.status);
  const href = movementHref(movement, from);

  if (layout === "card") {
    const Icon = movement.methodLabel?.toLowerCase().includes("caja")
      ? CashRegisterIcon
      : movement.methodLabel
        ? Store
        : QrCode;
    return (
      <li>
        <Link
          href={href}
          className="flex min-h-16 flex-wrap items-center gap-3 bg-surface p-3 md:gap-2 md:px-0 lg:gap-3 lg:rounded-md lg:border lg:border-border lg:px-3 xl:rounded-none xl:border-0 xl:px-0 xl:py-4"
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary lg:size-12">
            <Icon aria-hidden="true" className="size-6" />
          </span>
          <span className="min-w-16 flex-1 min-[360px]:min-w-[5.5rem] md:min-w-20 lg:min-w-[5.5rem]">
            <span className="block break-words text-lg font-bold text-foreground lg:text-xl">
              {movementTitle(movement)}
            </span>
            <span className="mt-1 block">
              <StatusBadge
                tone={status.tone}
                label={status.label}
                className="min-h-0 max-w-full flex-wrap bg-transparent px-0 font-bold min-[360px]:text-base min-[360px]:[&_svg]:size-5 lg:text-lg"
              />
            </span>
            <span className="sr-only">, referencia {movement.reference}</span>
          </span>
          <span className="ml-auto flex shrink-0 flex-col items-end text-right">
            <span className="order-1 text-sm font-medium text-ink-500 lg:text-base xl:order-3">
              {movement.occurredLabel}
            </span>
            <span className="order-2 text-xs font-medium text-ink-500 min-[360px]:text-sm">
              {movement.methodLabel === "QR de mostrador"
                ? "Importe recibido"
                : "Importe comercial"}
            </span>
            <span className="order-3 mt-1 text-lg font-bold tabular-nums text-foreground min-[360px]:text-xl lg:text-2xl xl:order-1 xl:mt-0">
              {formatMxn(movement.amountCents)}
            </span>
          </span>
        </Link>
      </li>
    );
  }

  return (
    <li>
      <Link
        href={href}
        className="flex min-h-16 items-center gap-3 rounded-md py-2"
      >
        <span className="min-w-0 flex-1">
          <span className="block text-lg font-semibold tabular-nums text-foreground">
            {formatMxn(movement.amountCents)}
          </span>
          <span className="block truncate text-sm text-muted-foreground">
            {movement.methodLabel ? `${movement.methodLabel} · ` : null}
            {movement.occurredLabel}
            <span className="sr-only">, referencia </span>
            <span aria-hidden="true"> · </span>
            {movement.reference}
          </span>
        </span>
        <StatusBadge tone={status.tone} label={status.label} />
        <ChevronRight
          aria-hidden="true"
          className="size-5 shrink-0 text-muted-foreground"
        />
      </Link>
    </li>
  );
}
