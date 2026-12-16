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
          className="flex min-h-16 items-center gap-3 bg-surface p-3 md:px-0"
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary">
            <Icon aria-hidden="true" className="size-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block break-words text-lg font-bold text-foreground">
              {movementTitle(movement)}
            </span>
            <span className="mt-1 block">
              <StatusBadge
                tone={status.tone}
                label={status.label}
                className="min-h-0 bg-transparent px-0"
              />
            </span>
            <span className="sr-only">, referencia {movement.reference}</span>
          </span>
          <span className="shrink-0 text-right">
            <span className="block text-sm text-ink-500">
              {movement.occurredLabel}
            </span>
            <span className="block text-xs text-ink-500">
              {movement.methodLabel === "QR de mostrador"
                ? "Importe recibido"
                : "Importe comercial"}
            </span>
            <span className="mt-1 block text-lg font-bold tabular-nums text-foreground">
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
