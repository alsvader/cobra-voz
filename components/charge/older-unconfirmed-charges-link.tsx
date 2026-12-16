import Link from "next/link";
import { ChevronRight, CircleAlert } from "lucide-react";
import { salesListPath } from "@/modules/sales/filter";

/**
 * Atajo de recuperación junto al historial cuando la incertidumbre es antigua.
 * No presenta estos cobros como pagos confirmados ni sustituye al aviso de hoy.
 */
export function OlderUnconfirmedChargesLink({
  allBranches = false,
}: {
  allBranches?: boolean;
}) {
  return (
    <Link
      href={salesListPath({
        status: "qr_uncertain",
        scope: allBranches ? "negocio" : undefined,
      })}
      className="flex min-h-11 w-full items-center gap-2 rounded-md border border-status-incident/20 bg-status-incident-soft px-3 py-2 text-sm font-semibold text-status-incident hover:border-status-incident focus-visible:outline-offset-2"
    >
      <CircleAlert aria-hidden="true" className="size-4 shrink-0" />
      <span className="min-w-0 flex-1">
        Ver cobros sin confirmar anteriores
      </span>
      <ChevronRight aria-hidden="true" className="size-4 shrink-0" />
    </Link>
  );
}
