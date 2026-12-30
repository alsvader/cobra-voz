import {
  PRODUCT_CATEGORY_MESSAGE,
  PRODUCT_NAME_MESSAGE,
  PRODUCT_NAME_TAKEN_MESSAGE,
  PRODUCT_PRICE_MESSAGE,
  STOCK_REASON_MESSAGE,
} from "@/modules/catalog/service";

export const CATALOG_ERRORS: Record<string, string> = {
  invalid_name: PRODUCT_NAME_MESSAGE,
  invalid_kind: "Elige artículo o paquete.",
  invalid_category: PRODUCT_CATEGORY_MESSAGE,
  invalid_description: "La descripción puede tener hasta 280 caracteres.",
  invalid_price: PRODUCT_PRICE_MESSAGE,
  invalid_cost:
    "Revisa el precio de compra: debe ser un importe en pesos, con máximo dos decimales y hasta $999,999.99.",
  invalid_branch_price:
    "Revisa el precio propio de cada sucursal seleccionada: debe ser mayor que $0.00, con máximo dos decimales y hasta $999,999.99.",
  name_taken: PRODUCT_NAME_TAKEN_MESSAGE,
  not_found: "No encontramos ese producto.",
  branch_not_found:
    "Una sucursal no pertenece a este negocio o está deshabilitada.",
  invalid_branches:
    "Selecciona al menos una sucursal habilitada, sin repetirla.",
  invalid_initial_stock:
    "Escribe una existencia inicial entera entre 0 y 2147483647 en cada sucursal con conteo.",
  invalid_idempotency_key:
    "No se pudo identificar esta solicitud. Vuelve a abrir el formulario.",
  idempotency_conflict:
    "Esta solicitud ya se utilizó con otros datos. Revisa si el producto ya existe antes de iniciar otra alta.",
  offer_missing: "Este producto no está asignado a esa sucursal.",
  offer_in_use:
    "Esta sucursal tiene ajustes, unidades apartadas o pedidos activos. Márcalo agotado en lugar de quitarlo.",
  stock_not_tracked: "Activa el conteo antes de ajustar la cantidad.",
  stock_remaining: "Deja la cantidad en cero antes de dejar de contar.",
  stock_in_orders:
    "Este producto está en pedidos confirmados. Entrégalos o cancélalos antes de desactivar el conteo.",
  invalid_adjustment: STOCK_REASON_MESSAGE,
  insufficient_stock: "La cantidad no puede quedar por debajo de lo apartado.",
  photo_rejected: "Usa una imagen JPG, PNG o WebP de hasta 4 MB.",
  photo_unavailable:
    "No pudimos guardar la foto. El producto sí quedó registrado.",
  unavailable: "No pudimos guardar el cambio. Inténtalo de nuevo.",
};

export function catalogErrorMessage(code: string | undefined): string | null {
  if (!code) return null;
  return CATALOG_ERRORS[code] ?? null;
}
