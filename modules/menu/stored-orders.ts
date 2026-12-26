/** Pedidos recientes del menú público, guardados en el navegador del cliente. */

export type StoredOrder = {
  token: string;
  reference: string | null;
  totalCents: number | null;
  at: number | null;
};

export const ORDER_TOKEN = /^[0-9a-f]{32}$/;
export const MAX_STORED_ORDERS = 8;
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
    return parsed
      .flatMap((item): StoredOrder[] => {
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
      })
      .slice(0, MAX_STORED_ORDERS);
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
      JSON.stringify(list.slice(0, MAX_STORED_ORDERS)),
    );
  } catch {
    /* Si el navegador bloquea el almacenamiento, la lista solo vive en memoria. */
  }
  window.dispatchEvent(new Event(ORDERS_EVENT));
}
