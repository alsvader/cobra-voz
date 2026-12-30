/**
 * Precio propio de una sucursal durante el alta.
 *
 * Módulo puro y sin dependencias de servidor: lo usan el formulario (para
 * avisar mientras se escribe) y la acción (para rechazar lo que llegue mal).
 * Las reglas de importe son exactamente las de `parseAmountToCents`; aquí solo
 * se traducen a mensajes que nombran la sucursal concreta.
 */
import {
  MAX_AMOUNT_CENTS,
  parseAmountToCents,
  type AmountError,
} from "@/modules/charges/amount";

const MAX_LABEL = `$${(MAX_AMOUNT_CENTS / 100).toLocaleString("es-MX", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})}`;

/**
 * Mensajes por tipo de error. `{sucursal}` se sustituye por el nombre real de
 * la sucursal; si no se conoce, se usa el nombre del campo.
 */
export const BRANCH_PRICE_MESSAGES: Record<AmountError, string> = {
  empty: "Escribe el precio de {sucursal} o marca «Usar el precio de venta».",
  invalid_format: "Escribe solo números, por ejemplo 65 o 65.50.",
  decimal_comma: "Usa punto para los centavos, por ejemplo 65.50.",
  too_many_decimals: "Usa máximo dos decimales, por ejemplo 65.50.",
  not_positive: "El precio de {sucursal} debe ser mayor que $0.00.",
  too_large: `El precio de {sucursal} no puede superar ${MAX_LABEL}.`,
};

const DEFAULT_LABEL = "esta sucursal";

/**
 * Mensaje del precio propio ya personalizado con el nombre de la sucursal, o
 * `null` si el texto es un importe válido.
 */
export function branchPriceMessage(
  raw: string,
  branchName?: string,
): string | null {
  const parsed = parseAmountToCents(raw);
  if (parsed.ok) return null;
  const label = branchName?.trim() ? branchName.trim() : DEFAULT_LABEL;
  return BRANCH_PRICE_MESSAGES[parsed.error].replaceAll("{sucursal}", label);
}

/** `true` si el texto puede guardarse como precio propio. */
export function isValidBranchPrice(raw: string): boolean {
  return parseAmountToCents(raw).ok;
}
