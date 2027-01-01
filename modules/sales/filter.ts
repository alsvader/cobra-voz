import { ROUTES } from "@/lib/routes";
import type { ChargeStatus } from "@/modules/charges/types";
import { businessMonthRange } from "./business-day";

/** Orden del filtro de Ventas. Las etiquetas salen de `movementStatus`. */
export const MOVEMENT_FILTER_STATUSES = [
  "paid",
  "waiting_payment",
  "expired",
  "locally_closed",
  "incident",
  "qr_uncertain",
  "created",
] as const satisfies readonly ChargeStatus[];

/** `null` es «Todos». Un valor desconocido también: no esconde el historial. */
export function parseMovementStatus(
  raw: string | null | undefined,
): ChargeStatus | null {
  if (!raw) return null;
  return (MOVEMENT_FILTER_STATUSES as readonly string[]).includes(raw)
    ? (raw as ChargeStatus)
    : null;
}

export function salesFilterPath(status: ChargeStatus | null): string {
  if (!status) return ROUTES.sales;
  return `${ROUTES.sales}?${new URLSearchParams({ estado: status }).toString()}`;
}

/** Periodos de Ventas. `todos` es el historial completo y el valor por defecto. */
export const MOVEMENT_PERIODS = ["hoy", "semana", "mes", "todos"] as const;

export type MovementPeriod = (typeof MOVEMENT_PERIODS)[number];

/** Cortes del mes. `actual` es el mes en curso y el valor por defecto. */
export const MONTH_CUTS = ["actual", "anterior", "previo"] as const;

export type MonthCut = (typeof MONTH_CUTS)[number];

const PERIOD_LABELS: Record<MovementPeriod, string> = {
  hoy: "Hoy",
  semana: "Semana",
  mes: "Mes",
  todos: "Todos",
};

const MONTH_CUT_TITLES: Record<MonthCut, string> = {
  actual: "Este mes",
  anterior: "Anterior",
  previo: "Previo",
};

const MONTHS_BACK: Record<MonthCut, 0 | 1 | 2> = {
  actual: 0,
  anterior: 1,
  previo: 2,
};

export function periodLabel(period: MovementPeriod): string {
  return PERIOD_LABELS[period];
}

export function parseMovementPeriod(
  raw: string | null | undefined,
): MovementPeriod {
  if (raw && (MOVEMENT_PERIODS as readonly string[]).includes(raw)) {
    return raw as MovementPeriod;
  }
  return "todos";
}

export function parseMonthCut(raw: string | null | undefined): MonthCut {
  if (raw === "anterior" || raw === "previo") return raw;
  return "actual";
}

/** Una página ausente o inválida es la primera. */
export function parseSalesPage(raw: string | null | undefined): number {
  if (!raw) return 1;
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed < 1) return 1;
  return parsed;
}

export function monthsBackForCut(cut: MonthCut): 0 | 1 | 2 {
  return MONTHS_BACK[cut];
}

export function monthCutChoices(
  timeZone: string,
  now: Date,
): { cut: MonthCut; label: string }[] {
  return MONTH_CUTS.map((cut) => {
    const range = businessMonthRange(timeZone, now, MONTHS_BACK[cut]);
    return { cut, label: `${MONTH_CUT_TITLES[cut]} · ${range.monthLabel}` };
  });
}

export type SalesScope = "sucursal" | "negocio";

/** Sin parámetro, o con un valor desconocido, el historial es el de la sucursal. */
export function parseSalesScope(raw: string | null | undefined): SalesScope {
  return raw === "negocio" ? "negocio" : "sucursal";
}

export type SalesListQuery = {
  status?: ChargeStatus | null;
  period?: MovementPeriod;
  cut?: MonthCut;
  page?: number;
  scope?: SalesScope;
  manualPage?: number;
};

function salesQuery(query: SalesListQuery): string {
  const params = new URLSearchParams();
  if (query.status) params.set("estado", query.status);
  const period = query.period ?? "todos";
  if (period !== "todos") params.set("periodo", period);
  if (period === "mes" && query.cut && query.cut !== "actual") {
    params.set("corte", query.cut);
  }
  if (query.page && query.page > 1) params.set("pagina", String(query.page));
  if (query.scope === "negocio") params.set("alcance", "negocio");
  if (query.manualPage && query.manualPage > 1)
    params.set("abonosPagina", String(query.manualPage));
  return params.toString();
}

/** Enlace de la pantalla de Ventas. Omite los valores por defecto. */
export function salesListPath(query: SalesListQuery = {}): string {
  const search = salesQuery(query);
  return search ? `${ROUTES.sales}?${search}` : ROUTES.sales;
}

/** Misma consulta que la pantalla, contra el API. */
export function salesApiPath(query: SalesListQuery = {}): string {
  const search = salesQuery(query);
  return search ? `/api/sales?${search}` : "/api/sales";
}

/** Construye la vuelta únicamente con filtros conocidos, nunca con una URL externa. */
export function salesReturnPath(raw: {
  estado?: string;
  periodo?: string;
  corte?: string;
  pagina?: string;
  alcance?: string;
  abonosPagina?: string;
}): string {
  return salesListPath({
    status: parseMovementStatus(raw.estado),
    period: parseMovementPeriod(raw.periodo),
    cut: parseMonthCut(raw.corte),
    page: parseSalesPage(raw.pagina),
    scope: parseSalesScope(raw.alcance),
    manualPage: parseSalesPage(raw.abonosPagina),
  });
}

/** El detalle solo transporta filtros serializados de la lista. */
export function salesDetailPath(id: string, query: SalesListQuery): string {
  const params = new URLSearchParams(salesQuery(query));
  params.set("desde", "ventas");
  return `${ROUTES.sales}/${encodeURIComponent(id)}?${params.toString()}`;
}
