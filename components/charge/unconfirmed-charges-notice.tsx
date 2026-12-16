import Link from "next/link";
import { Notice } from "@/components/ui/notice";
import { buttonVariants } from "@/components/ui/button";
import { salesListPath } from "@/modules/sales/filter";
import { cn } from "@/lib/utils";

/**
 * Aviso de Inicio cuando hay cobros sin confirmar de hoy. No elige uno:
 * abre Ventas ya filtrado a ese estado, incluidos los de otros días.
 */
export function UnconfirmedChargesNotice({
  allBranches = false,
}: {
  allBranches?: boolean;
}) {
  return (
    <Notice
      tone="incident"
      label="Cobros sin confirmar"
      className="w-full"
      action={
        <Link
          href={salesListPath({
            status: "qr_uncertain",
            scope: allBranches ? "negocio" : undefined,
          })}
          className={cn(
            buttonVariants({ variant: "secondary", size: "md" }),
            "w-full",
          )}
        >
          Ver en Ventas
        </Link>
      }
    >
      Hay cobros de hoy de los que no sabemos si se crearon.
    </Notice>
  );
}
