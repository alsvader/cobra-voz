import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { ContextSwitches } from "@/components/home/context-switches";

/** Cabecera transversal G01 para las superficies de Administración. */
export function AdminContextHeader({
  merchantName,
  branchName,
  desde,
  backHref,
  backLabel,
}: {
  merchantName: string;
  branchName: string;
  desde: string;
  backHref?: string;
  backLabel?: string;
}) {
  return (
    <div className="px-4 pt-3 min-[360px]:px-5 md:flex md:items-center md:justify-between md:gap-6 md:px-6 md:pt-6 lg:pl-[8.25rem] lg:pt-11 xl:hidden">
      <div className="flex flex-col gap-2 rounded-lg border border-border bg-surface p-3 md:w-full md:flex-row md:items-center md:justify-between md:gap-6 md:border-0 md:bg-transparent md:p-0">
        <div className="flex min-w-0 items-center gap-2">
          {backHref && backLabel ? (
            <Link
              href={backHref}
              aria-label={backLabel}
              className="-ml-2 flex size-11 shrink-0 items-center justify-center rounded-md text-foreground hover:bg-muted md:hidden"
            >
              <ArrowLeft aria-hidden="true" className="size-6" />
            </Link>
          ) : null}
          <Logo className="h-10 shrink-0 md:h-11" />
        </div>
        <ContextSwitches
          merchantName={merchantName}
          branchName={branchName}
          desde={desde}
          compact
          className="md:max-w-[35rem]"
        />
      </div>
    </div>
  );
}
