export const ROUTES = {
  home: "/",
  login: "/acceso",
  register: "/registro",
  app: "/inicio",
  settings: "/configuracion",
  /** Recorrido de cobro: P02 (`/cobro/confirmar`) y P03 (`/cobro/[id]`). */
  charge: "/cobro",
  confirmAmount: "/cobro/confirmar",
  /** P04 Ventas y A03 Detalle (`/ventas/[id]`). */
  sales: "/ventas",
  /** QR fijo del mostrador. El cliente escribe el importe. */
  counter: "/mostrador",
  /** Lista de negocios de la cuenta y alta de otro. */
  businesses: "/negocios",
  newBusiness: "/negocios/nuevo",
  /** Sucursales del negocio activo. */
  branches: "/sucursales",
  newBranch: "/sucursales/nuevo",
  /** Catálogo del negocio. La oferta cambia por sucursal. */
  products: "/productos",
  /** Misma ruta del catálogo. La vista lee las ofertas de la sucursal activa. */
  inventory: "/productos?vista=inventario",
  newProduct: "/productos/nuevo",
  /** Catálogo de categorías del negocio. */
  categories: "/productos/categorias",
  /** Venta con carrito en la sucursal activa. */
  caja: "/caja",
  /** El cliente llega aquí después de pagar un enlace. No marca el cobro. */
  paymentLinkPaid: "/enlace/pago-completado",
  /** El cliente llega aquí si cancela o regresa del enlace. */
  paymentLinkCancelled: "/enlace/pago-cancelado",
  /** Publicación del menú o catálogo digital. */
  menuDesk: "/productos/menu",
  /** Comandas o pedidos de la sucursal activa. */
  kitchen: "/comandas",
} as const;

/** Seguimiento público de un pedido. El token no es el folio. */
export function orderPath(accessToken: string): string {
  return `/pedido/${accessToken}`;
}

/** Enlace público del negocio. Con sucursal, abre esa oferta. */
export function publicMenuPath(publicCode: string, branchId?: string): string {
  const path = `/m/${publicCode}`;
  if (!branchId) return path;
  return `${path}?sucursal=${encodeURIComponent(branchId)}`;
}

/** Vista previa autenticada de una sucursal, publicada o no. */
export function menuPreviewPath(branchId: string): string {
  return `${ROUTES.menuDesk}/vista?sucursal=${encodeURIComponent(branchId)}`;
}

/** P03 — Cobro CoDi de un cobro concreto. */
export function chargePath(chargeId: string): string {
  return `${ROUTES.charge}/${chargeId}`;
}

export type SaleOrigin = "inicio" | "ventas" | "cobro" | "mostrador";

/** A03. `from` dice a dónde vuelve «Volver»; solo se aceptan esos orígenes. */
export function salePath(chargeId: string, from?: SaleOrigin): string {
  const path = `${ROUTES.sales}/${chargeId}`;
  return from ? `${path}?desde=${from}` : path;
}

export function saleOrigin(raw: string | undefined): SaleOrigin {
  if (raw === "inicio" || raw === "cobro" || raw === "mostrador") return raw;
  return "ventas";
}

/** Rutas privadas (requieren sesión). */
export const PRIVATE_PATH_PREFIXES: readonly string[] = [
  ROUTES.app,
  ROUTES.settings,
  ROUTES.charge,
  ROUTES.sales,
  ROUTES.counter,
  ROUTES.businesses,
  ROUTES.branches,
  ROUTES.products,
  ROUTES.caja,
  ROUTES.kitchen,
];

const SALE_DETAIL = /^\/ventas\/[^/]+$/;

/**
 * Pantalla a la que se vuelve después de activar un negocio. Un cobro abierto
 * o el detalle de una venta no se quedan en pantalla: el cobro sigue en el
 * negocio donde se creó.
 */
export function destinationAfterSwitch(raw: string | null | undefined): string {
  const safe = sanitizeNextPath(raw);
  if (!safe) return ROUTES.app;
  const path = safe.split("?")[0] ?? safe;
  if (path === ROUTES.charge || path.startsWith(`${ROUTES.charge}/`)) {
    return ROUTES.app;
  }
  if (SALE_DETAIL.test(path)) return ROUTES.app;
  return safe;
}

/** Lista de negocios, recordando desde dónde se abrió. */
export function businessesPath(desde?: string | null): string {
  const safe = sanitizeNextPath(desde);
  if (!safe) return ROUTES.businesses;
  return `${ROUTES.businesses}?desde=${encodeURIComponent(safe)}`;
}

export function branchesPath(desde?: string | null): string {
  const safe = sanitizeNextPath(desde);
  if (!safe) return ROUTES.branches;
  return `${ROUTES.branches}?desde=${encodeURIComponent(safe)}`;
}

export function newBranchPath(desde?: string | null): string {
  const safe = sanitizeNextPath(desde);
  if (!safe) return ROUTES.newBranch;
  return `${ROUTES.newBranch}?desde=${encodeURIComponent(safe)}`;
}

export function productPath(productId: string): string {
  return `${ROUTES.products}/${productId}`;
}

export function newBusinessPath(desde?: string | null): string {
  const safe = sanitizeNextPath(desde);
  if (!safe) return ROUTES.newBusiness;
  return `${ROUTES.newBusiness}?desde=${encodeURIComponent(safe)}`;
}

/** Destino del «Volver» mientras todavía no se cambia de negocio. */
export function returnPath(raw: string | null | undefined): string {
  return sanitizeNextPath(raw) ?? ROUTES.app;
}

export function isPrivatePath(pathname: string): boolean {
  return PRIVATE_PATH_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

/**
 * Destino al que volver tras iniciar sesión. Solo se aceptan rutas privadas
 * propias: cualquier otra cosa (URL absoluta, `//host`, esquemas, `\`) se
 * descarta para evitar open redirects.
 */
export function sanitizeNextPath(
  raw: string | null | undefined,
): string | null {
  if (
    !raw ||
    !raw.startsWith("/") ||
    raw.startsWith("//") ||
    raw.includes("\\")
  ) {
    return null;
  }
  try {
    const url = new URL(raw, "http://cobravoz.invalid");
    if (
      url.origin !== "http://cobravoz.invalid" ||
      !isPrivatePath(url.pathname)
    ) {
      return null;
    }
    return `${url.pathname}${url.search}`;
  } catch {
    return null;
  }
}

export type LoginReason = "sesion-expirada" | "sin-comercio";

export function loginUrl(
  options: { next?: string; reason?: LoginReason } = {},
) {
  const params = new URLSearchParams();
  if (options.reason) params.set("motivo", options.reason);
  const next = sanitizeNextPath(options.next);
  if (next) params.set("siguiente", next);
  const query = params.toString();
  return query ? `${ROUTES.login}?${query}` : ROUTES.login;
}
