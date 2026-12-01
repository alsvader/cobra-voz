import Link from "next/link";
import { Notice } from "@/components/ui/notice";
import { buttonVariants } from "@/components/ui/button";
import { salesFilterPath } from "@/modules/sales/filter";
import { cn } from "@/lib/utils";

/**
 * Aviso de Inicio cuando hay cobros esperando el pago. No elige uno: abre
 * Ventas ya filtrado a ese estado. Los sin confirmar van a su propio aviso.
 */
export function PendingChargeNotice() {
  return (
    <Notice
      tone="warning"
      label="Cobros pendientes"
      className="w-full"
      action={
        <Link
          href={salesFilterPath("waiting_payment")}
          className={cn(
            buttonVariants({ variant: "secondary", size: "md" }),
            "w-full",
          )}
        >
          Ver en Ventas
        </Link>
      }
    >
      Hay cobros que siguen esperando el pago.
    </Notice>
  );
}
