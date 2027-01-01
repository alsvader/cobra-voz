import type { ChargeStatus } from "@/modules/charges/types";

/** Fila del historial. El importe capturado no implica que esté pagado. */
export type MovementDto = {
  id: string;
  reference: string;
  status: ChargeStatus;
  amountCents: number;
  /** Solo existe con evidencia de un pago conciliado. */
  receivedCents?: number | null;
  channelLabel?: string | null;
  originLabel?: string | null;
  /** Solo el QR de mostrador lo llena. El resto del historial no lo muestra. */
  methodLabel?: string | null;
  /** Instante que ordena la fila: `paid_at` si está conciliado, si no la creación. */
  occurredAt: string;
  occurredLabel: string;
};

export type MovementPage = {
  movements: MovementDto[];
  nextCursor: string | null;
  /** Presentes cuando la lista es una página de Ventas, no el recorte de Inicio. */
  page?: number;
  pageSize?: number;
  total?: number;
};

/** A03. Solo lectura. `receivedCents` existe únicamente con un pago conciliado. */
export type MovementDetail = {
  id: string;
  reference: string;
  status: ChargeStatus;
  requestedCents: number;
  receivedCents: number | null;
  createdLabel: string;
  paidLabel: string | null;
  recordedLabel: string | null;
  /** Canal registrado para el cobro; null si no se reconoce. */
  channelLabel: string | null;
  /** «QR de mostrador» en ese código; «CoDi» en el resto. */
  methodLabel: string;
  explanation: string;
  /**
   * Concepto a mostrar. Con pago, el del aviso si vino; si no, el que escribió
   * el comercio. Sin pago, solo el escrito.
   */
  concept: string | null;
  /**
   * Referencia numérica a mostrar. Con pago, la del aviso o la del instrumento.
   * Sin pago, solo la que escribió el comercio. `0` es un valor.
   */
  numRef: number | null;
  /** Presente solo cuando el cobro salió de un carrito. */
  sale: SaleBreakdown | null;
};

export type SaleBreakdown = {
  originLabel: "Caja" | "Menú";
  branchName: string;
  totalCents: number;
  lines: Array<{
    name: string;
    quantity: number;
    unitPriceCents: number;
    lineTotalCents: number;
  }>;
  /** Segundos desde el primer artículo hasta el QR. Vacío si no se midió. */
  qrWaitLabel: string | null;
  priceCorrections: number;
};

export type DailySummary = {
  totalCents: number;
  count: number;
};
