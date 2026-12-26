/** Pedidos del menú público guardados en el navegador del cliente. */

export type StoredOrder = {
  token: string;
  reference: string | null;
  totalCents: number | null;
  at: number | null;
};

export const ORDER_TOKEN = /^[0-9a-f]{32}$/;
export function orderTimestamp(): number {
  return Date.now();
}

export const ORDERS_EVENT = "cobravoz-orders";

export function storedOrdersKey(publicCode: string): string {
  return `cobravoz.pedidos.${publicCode}`;
}

export function parseStoredOrders(raw: string | null): StoredOrder[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((item): StoredOrder[] => {
      if (!item || typeof item !== "object") return [];
      const { token, reference, totalCents, at } = item as Record<
        string,
        unknown
      >;
      if (typeof token !== "string" || !ORDER_TOKEN.test(token)) return [];
      return [
        {
          token,
          reference: typeof reference === "string" ? reference : null,
          totalCents: typeof totalCents === "number" ? totalCents : null,
          at: typeof at === "number" ? at : null,
        },
      ];
    });
  } catch {
    return [];
  }
}

function readStoredOrders(publicCode: string): StoredOrder[] {
  try {
    return parseStoredOrders(
      window.localStorage.getItem(storedOrdersKey(publicCode)),
    );
  } catch {
    return [];
  }
}

/**
 * Registra un pedido al inicio de la lista, sin duplicar por token. Se llama
 * al crear el pedido y al abrir su seguimiento, así un enlace abierto desde
 * otro dispositivo también queda en «Mis pedidos».
 */
export function rememberStoredOrder(
  publicCode: string,
  order: StoredOrder,
): void {
  const list = readStoredOrders(publicCode).filter(
    (item) => item.token !== order.token,
  );
  list.unshift(order);
  try {
    window.localStorage.setItem(
      storedOrdersKey(publicCode),
      JSON.stringify(list),
    );
  } catch {
    /* Si el navegador bloquea el almacenamiento, la lista solo vive en memoria. */
  }
  window.dispatchEvent(new Event(ORDERS_EVENT));
}

/** Abrir un seguimiento no cambia el orden de una compra ya guardada. */
export function rememberViewedOrder(
  publicCode: string,
  order: StoredOrder,
): void {
  if (!readStoredOrders(publicCode).some((item) => item.token === order.token))
    rememberStoredOrder(publicCode, order);
}

/** Incluye el formato anterior, sin duplicar identificadores. */
export function storedOrderTokens(publicCode: string): string[] {
  try {
    const tokens = readStoredOrders(publicCode).map((order) => order.token);
    const legacy = window.localStorage.getItem(`cobravoz.pedido.${publicCode}`);
    if (legacy && ORDER_TOKEN.test(legacy) && !tokens.includes(legacy))
      tokens.unshift(legacy);
    return [...new Set(tokens)];
  } catch {
    return [];
  }
}
