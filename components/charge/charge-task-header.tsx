import { and, eq } from "drizzle-orm";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { ArrowLeft, ChevronDown } from "lucide-react";
import { getDb } from "@/adapters/db/client";
import { Logo } from "@/components/brand/logo";
import { AppRail, AppSidebar } from "@/components/shell/app-nav";
import { branchesPath, chargePath } from "@/lib/routes";
import { branches, charges } from "@/adapters/db/schema";
import { chargeIdSchema } from "@/modules/charges/schemas";
import { findActiveBranchForUser } from "@/modules/branches/service";
import { requireMerchantContext } from "@/modules/identity/guards";
import { listMerchantsForUser } from "@/modules/identity/merchant-access";

export type ChargeTaskContext = {
  merchantName: string;
  branchName: string;
};

/**
 * Cabecera de la tarea enfocada de cobro (G02): volver, marca y contexto.
 * El comercio y la sucursal son solo lectura: la atribución de un cobro no
 * se cambia desde aquí.
 */
export function ChargeTaskBar({
  backHref,
  backLabel,
  context,
  branchHref,
}: {
  backHref: string;
  backLabel: string;
  context?: ChargeTaskContext;
  /** Cambiar de sucursal solo tiene sentido antes de emitir el cobro. */
  branchHref?: string;
}) {
  return (
    <header className="flex flex-col px-4 pt-3 min-[400px]:px-5 md:px-6">
      <div className="flex min-h-14 items-center gap-2 pb-2">
        <Link
          href={backHref}
          aria-label={backLabel}
          className="-ml-2.5 flex size-11 shrink-0 items-center justify-center rounded-md text-foreground hover:bg-muted"
        >
          <ArrowLeft aria-hidden="true" className="size-6" />
        </Link>
        <Logo className="h-10 xl:hidden" />
        <span className="hidden text-lg font-semibold text-foreground xl:inline">
          {backLabel}
        </span>
      </div>
      <div className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-border py-3">
        {context ? (
          <>
            <p className="min-w-0 break-words text-xl font-bold text-foreground">
              {context.merchantName}
              <span className="sr-only">, comercio del cobro</span>
            </p>
            {branchHref ? (
              <Link
                href={branchHref}
                className="flex min-h-11 min-w-0 items-center gap-2 rounded-md text-lg text-ink-600 hover:text-primary"
              >
                <span className="min-w-0 break-words">
                  {context.branchName}
                </span>
                <ChevronDown
                  aria-hidden="true"
                  className="size-5 shrink-0 text-ink-500"
                />
                <span className="sr-only">, cambiar de sucursal</span>
              </Link>
            ) : (
              <p className="min-w-0 break-words text-lg text-ink-600">
                {context.branchName}
                <span className="sr-only">, sucursal del cobro</span>
              </p>
            )}
          </>
        ) : (
          <span aria-hidden="true" className="h-6" />
        )}
      </div>
    </header>
  );
}

type AmountSearch = Promise<{ centavos?: string; frase?: string }>;

async function ChargeTaskContextBar({
  backHref,
  backLabel,
  switchBranchFrom,
  chargeParams,
}: ChargeTaskHeaderProps) {
  const { merchantId, userId } = await requireMerchantContext();
  const db = getDb();
  const [memberships, branch] = await Promise.all([
    listMerchantsForUser(db, userId, { includeDisabled: true }),
    findActiveBranchForUser(db, userId, merchantId),
  ]);
  const merchant = memberships.find((item) => item.id === merchantId);
  let branchName = branch.name;
  let branchHref: string | undefined;
  if (chargeParams) {
    // El contexto de un cobro ya emitido es el de su sucursal, no la activa.
    const id = chargeIdSchema.safeParse((await chargeParams).id);
    if (id.success) {
      const [row] = await db
        .select({ name: branches.name })
        .from(charges)
        .innerJoin(branches, eq(branches.id, charges.branchId))
        .where(and(eq(charges.id, id.data), eq(charges.merchantId, merchantId)))
        .limit(1);
      if (row) {
        branchName = row.name;
        // El cobro conserva su sucursal; cambiar la activa solo afecta al siguiente.
        branchHref = branchesPath(chargePath(id.data));
      }
    }
  }
  if (switchBranchFrom) {
    const { centavos, frase } = await switchBranchFrom.search;
    const query = new URLSearchParams();
    if (centavos) query.set("centavos", centavos);
    if (frase) query.set("frase", frase);
    const search = query.toString();
    branchHref = branchesPath(
      search ? `${switchBranchFrom.path}?${search}` : switchBranchFrom.path,
    );
  }

  return (
    <ChargeTaskBar
      backHref={backHref}
      backLabel={backLabel}
      branchHref={branchHref}
      context={{
        merchantName: merchant?.name ?? "Tu comercio",
        branchName,
      }}
    />
  );
}

type ChargeTaskHeaderProps = {
  backHref: string;
  backLabel: string;
  /** Con esto la sucursal es un enlace que regresa a la captura con su importe. */
  switchBranchFrom?: { path: string; search: AmountSearch };
  /** Cobro ya emitido: muestra su sucursal y deja el contexto sin editar. */
  chargeParams?: Promise<{ id: string }>;
};

/** Cabecera con el contexto real; mientras llega se pinta la marca y el volver. */
export function ChargeTaskHeader(props: ChargeTaskHeaderProps) {
  return (
    <Suspense
      fallback={
        <ChargeTaskBar backHref={props.backHref} backLabel={props.backLabel} />
      }
    >
      <ChargeTaskContextBar {...props} />
    </Suspense>
  );
}

/**
 * Marco de la tarea enfocada (G02): tarjeta blanca con cabecera y cuerpo sobre
 * el lienzo. 480 px en móvil y tablet, 520 px en escritorio (SPEC: 440–520).
 */
export function ChargeTaskFrame({
  backHref,
  backLabel,
  switchBranchFrom,
  chargeParams,
  children,
}: ChargeTaskHeaderProps & { children: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col bg-canvas md:fixed md:inset-x-0 md:bottom-0 md:top-[var(--offline-banner-h,0px)] md:flex-row md:overflow-hidden">
      <AppSidebar current="cobro" className="g01-desktop-sidebar" />
      <AppRail current="cobro" className="g01-tablet-rail lg:my-6 lg:w-24" />
      <div className="flex min-w-0 flex-1 justify-center px-3 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] min-[360px]:px-4 md:min-h-0 md:overflow-y-auto md:px-6 md:pt-8 md:pb-12 lg:pt-10 xl:px-8 xl:pt-12">
        <div className="w-full max-w-[30rem] self-start rounded-xl border border-border bg-surface shadow-card md:max-w-[32.5rem]">
          <ChargeTaskHeader
            backHref={backHref}
            backLabel={backLabel}
            switchBranchFrom={switchBranchFrom}
            chargeParams={chargeParams}
          />
          <main className="px-4 pb-6 min-[400px]:px-5 md:px-6 md:pb-8">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
