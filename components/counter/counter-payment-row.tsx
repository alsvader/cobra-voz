import Link from "next/link";
import { ChevronRight, CircleCheck, Store } from "lucide-react";
import { COUNTER_PAYMENT_METHOD } from "@/components/counter/payment-toast";
import { salePath } from "@/lib/routes";
import { formatMxn } from "@/modules/charges/amount";
import type { CounterPaymentDto } from "@/modules/counter/types";

/** Un pago confirmado del QR de mostrador; cada fila abre su detalle real. */
export function CounterPaymentRow({ payment }: { payment: CounterPaymentDto }) {
  return (
    <li>
      <Link
        href={salePath(payment.id, "mostrador")}
        className="flex min-h-16 items-center gap-2 px-3 py-3 min-[360px]:gap-3"
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary">
          <Store aria-hidden="true" className="size-6" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="sr-only">Importe recibido </span>
          <span className="flex flex-wrap items-baseline gap-x-1.5">
            <span className="text-lg font-bold tabular-nums text-foreground min-[390px]:text-xl">
              {formatMxn(payment.amountCents)}
            </span>
            <span className="text-xs font-semibold text-foreground">MXN</span>
          </span>
          <span className="mt-0.5 flex items-center gap-1.5 text-sm font-bold text-status-confirmed min-[360px]:text-base">
            <CircleCheck
              aria-hidden="true"
              className="size-4 shrink-0 min-[360px]:size-5"
            />
            Confirmado
          </span>
          <span className="sr-only">
            {COUNTER_PAYMENT_METHOD}, referencia {payment.reference}
          </span>
        </span>
        <span className="shrink-0 whitespace-nowrap text-xs font-medium text-ink-600 min-[360px]:text-sm min-[390px]:text-base">
          {payment.occurredLabel}
        </span>
        <ChevronRight
          aria-hidden="true"
          className="size-4 shrink-0 text-ink-500 min-[360px]:size-5"
        />
      </Link>
    </li>
  );
}
