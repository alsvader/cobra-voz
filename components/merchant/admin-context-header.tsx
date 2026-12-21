import { Logo } from "@/components/brand/logo";
import { ContextSwitches } from "@/components/home/context-switches";

/** Cabecera transversal G01 para las superficies de Administración. */
export function AdminContextHeader({
  merchantName,
  branchName,
  desde,
}: {
  merchantName: string;
  branchName: string;
  desde: string;
}) {
  return (
    <div className="px-4 pt-3 min-[360px]:px-5 md:flex md:items-center md:justify-between md:gap-6 md:px-6 md:pt-6 lg:pl-[8.25rem] lg:pt-11 xl:hidden">
      <div className="flex flex-col gap-2 rounded-lg border border-border bg-surface p-3 md:w-full md:flex-row md:items-center md:justify-between md:gap-6 md:border-0 md:bg-transparent md:p-0">
        <Logo className="h-10 shrink-0 md:h-11" />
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
