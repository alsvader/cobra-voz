import Link from "next/link";
import { salesListPath, type SalesScope } from "@/modules/sales/filter";
import type { ChargeStatus } from "@/modules/charges/types";
import type { MonthCut, MovementPeriod } from "@/modules/sales/filter";

/**
 * Con dos o más sucursales, alterna el total y el historial entre la sucursal
 * activa y el negocio completo.
 */
export function BranchScopeLink({
  branchCount,
  scope,
  surface,
  status,
  period,
  cut,
}: {
  branchCount: number;
  scope: SalesScope;
  surface: "inicio" | "ventas";
  status?: ChargeStatus | null;
  period?: MovementPeriod;
  cut?: MonthCut;
}) {
  if (branchCount < 2) return null;
  const next = scope === "negocio" ? "sucursal" : "negocio";
  const href =
    surface === "inicio"
      ? next === "negocio"
        ? "/inicio?alcance=negocio"
        : "/inicio"
      : salesListPath({
          status,
          period,
          cut,
          scope: next === "negocio" ? "negocio" : undefined,
        });
  const label = scope === "negocio" ? "Ver esta sucursal" : "Todo el negocio";

  return (
    <Link
      href={href}
      className="inline-flex min-h-11 items-center text-sm font-semibold text-teal-700 underline-offset-4 hover:underline"
    >
      {label}
    </Link>
  );
}
