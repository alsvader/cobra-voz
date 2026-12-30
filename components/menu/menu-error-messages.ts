import type { MenuError } from "@/modules/menu/service";

/**
 * Mensaje por campo del menú público. Cada regla tiene su propio texto: el
 * comerciante necesita saber qué corregir, no que «algo» falló.
 */
const ERRORS: Record<MenuError, string> = {
  not_found: "No encontramos esa sucursal.",
  invalid_phone: "Escribe un WhatsApp de 10 dígitos, o déjalo vacío.",
  invalid_address: "La dirección necesita entre 2 y 160 caracteres.",
  invalid_kind: "Elige menú o catálogo.",
  invalid_deposit_percent:
    "El anticipo sugerido va de 0 a 100. Déjalo vacío si no quieres sugerir uno.",
  invalid_delivery_fee:
    "El costo de entrega debe ser un importe en pesos. Déjalo vacío si no cobras entrega.",
  invalid_transfer_instructions:
    "Escribe las instrucciones de transferencia para ofrecer ese pago.",
  invalid_reservation: "El tiempo de apartado va de 16 minutos a 30 días.",
  invalid_payment_options:
    "Deja activa al menos una forma de pago: CoDi, efectivo o transferencia.",
};

export function menuErrorMessage(code: string | null): string | null {
  if (!code) return null;
  return code in ERRORS ? ERRORS[code as MenuError] : null;
}
