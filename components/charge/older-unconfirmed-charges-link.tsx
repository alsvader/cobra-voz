import Link from "next/link";
import { salesFilterPath } from "@/modules/sales/filter";

/**
 * Atajo de Inicio cuando los sin confirmar son de otros días. No usa el
 * aviso de incidencia: ese queda para los de hoy.
 */
export function OlderUnconfirmedChargesLink() {
  return (
    <Link
      href={salesFilterPath("qr_uncertain")}
      className="inline-flex min-h-11 w-full items-center justify-center text-center text-sm font-semibold text-teal-700 underline-offset-4 hover:text-teal-600 hover:underline"
    >
      Ver cobros sin confirmar anteriores
    </Link>
  );
}
