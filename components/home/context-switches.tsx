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
  compact = false,
}: {
  merchantName: string;
  branchName: string;
  desde: string;
  className?: string;
  compact?: boolean;
}) {
  const field =
    "flex min-h-11 min-w-0 flex-1 items-center justify-between gap-2 rounded-md border border-border-interactive bg-surface px-3 py-2 text-left text-base font-semibold text-foreground";

  return (
    <div
      className={cn(
        "flex min-w-0 flex-1 flex-wrap items-center gap-2 max-[359px]:flex-col max-[359px]:items-stretch",
        compact &&
          "gap-4 border-t border-border pt-2 max-[359px]:flex-row max-[359px]:items-center md:flex-[0_1_auto] md:flex-nowrap md:justify-end md:border-0 md:pt-0",
        className,
      )}
    >
      <Link
        href={businessesPath(desde)}
        className={cn(
          field,
          compact
            ? "border-0 bg-transparent px-0 text-lg font-bold md:flex-[0_1_auto] md:rounded-none md:text-base md:hover:text-primary md:focus-visible:outline-2 md:focus-visible:outline-offset-2 md:focus-visible:outline-focus xl:text-lg"
            : "font-bold xl:text-lg",
        )}
      >
        <span className="min-w-0 break-words">{merchantName}</span>
        <ChevronDown
          aria-hidden="true"
          className={cn("size-4 shrink-0 text-ink-500", compact && "hidden")}
        />
        <span className="sr-only">, cambiar de negocio</span>
      </Link>
      <Link
        href={branchesPath(desde)}
        className={cn(
          field,
          compact
            ? "w-auto max-w-[52%] flex-none justify-end gap-2 rounded-none border-0 bg-transparent px-0 text-base font-normal md:max-w-none md:flex-[0_1_auto] md:justify-between md:border-l md:border-border md:pl-4 md:font-medium md:hover:text-primary md:focus-visible:outline-2 md:focus-visible:outline-offset-2 md:focus-visible:outline-focus xl:text-lg"
            : "font-medium xl:text-lg",
        )}
      >
        <span className="min-w-0 break-words">{branchName}</span>
        <ChevronDown
          aria-hidden="true"
          className="size-4 shrink-0 text-ink-500"
        />
        <span className="sr-only">, cambiar de sucursal</span>
      </Link>
    </div>
  );
}
