/** Consulta únicamente los identificadores que el navegador posee, en lotes limitados. */
export type Purchase = {
  token: string;
  reference: string | null;
  merchantName: string;
  createdAt: string;
  totalCents: number;
  lines: { name: string; quantity: number; photoUrl: string | null }[];
};

const BATCH_SIZE = 8;

export async function fetchPurchases(
  publicCode: string,
  tokens: string[],
  signal: AbortSignal,
  stopAfterFirst = false,
): Promise<Purchase[]> {
  const unique = [...new Set(tokens)];
  const orders: Purchase[] = [];
  for (let index = 0; index < unique.length; index += BATCH_SIZE) {
    const response = await fetch(
      `/api/m/${encodeURIComponent(publicCode)}/compras`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tokens: unique.slice(index, index + BATCH_SIZE),
        }),
        signal,
      },
    );
    if (!response.ok) throw new Error("No se pudieron consultar las compras");
    const data = (await response.json()) as { orders: Purchase[] };
    orders.push(...data.orders);
    if (stopAfterFirst && orders.length) break;
  }
  if (stopAfterFirst) return orders;
  return orders.sort(
    (left, right) =>
      (Date.parse(right.createdAt) || 0) - (Date.parse(left.createdAt) || 0),
  );
}
