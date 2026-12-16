import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { businessesPath, branchesPath } from "@/lib/routes";
import { cn } from "@/lib/utils";

/**
 * Negocio y sucursal por separado. Siempre abren las listas reales, también
 * cuando solo hay una entidad: el operador no pierde el cambio de contexto.
 */
export function ContextSwitches({
  merchantName,
  branchName,
  desde,
  className,
}: {
  merchantName: string;
  branchName: string;
  desde: string;
  className?: string;
}) {
  const field =
    "flex min-h-11 min-w-0 flex-1 items-center justify-between gap-2 rounded-md border border-border-interactive bg-surface px-3 text-left text-base font-semibold text-foreground";

  return (
    <div className={cn("flex min-w-0 flex-1 flex-wrap items-center gap-2", className)}>
      <Link href={businessesPath(desde)} className={field}>
        <span className="truncate">{merchantName}</span>
        <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-ink-500" />
        <span className="sr-only">, cambiar de negocio</span>
      </Link>
      <Link href={branchesPath(desde)} className={field}>
        <span className="truncate">{branchName}</span>
        <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-ink-500" />
        <span className="sr-only">, cambiar de sucursal</span>
      </Link>
    </div>
  );
}
