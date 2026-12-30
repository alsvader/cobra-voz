/**
 * Margen de un producto: lo que queda después de descontar el costo.
 *
 * Módulo puro y con enteros, igual que `modules/charges/amount`. No importa
 * nada de servidor para poder usarse en el detalle y en pruebas sin base de
 * datos.
 */

export type Margin = {
  /** Precio de venta menos costo. Puede ser negativo (venta con pérdida). */
  marginCents: number;
  /**
   * Margen sobre el precio de venta, redondeado al entero más cercano.
   * `null` cuando el precio es 0 (no habría base de comparación).
   */
  marginPercent: number | null;
};

/**
 * Margen de una venta concreta. `null` si no se conoce el costo: es preferible
 * no mostrar nada a mostrar un margen del 100 % que sería falso.
 */
export function marginOf(
  priceCents: number,
  costCents: number | null | undefined,
): Margin | null {
  if (costCents == null) return null;
  const marginCents = priceCents - costCents;
  const marginPercent =
    priceCents > 0 ? Math.round((marginCents * 100) / priceCents) : null;
  return { marginCents, marginPercent };
}

/** `true` cuando la venta deja menos de lo que costó. */
export function isLoss(marginCents: number): boolean {
  return marginCents < 0;
}

/** «54 %» — el símbolo va separado por un espacio duro, como en es-MX. */
export function formatMarginPercent(percent: number): string {
  return `${percent} %`;
}
