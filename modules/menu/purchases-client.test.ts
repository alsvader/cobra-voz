import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchPurchases } from "./purchases-client";

const tokens = Array.from({ length: 17 }, (_, index) =>
  index.toString(16).padStart(32, "0"),
);
afterEach(() => vi.unstubAllGlobals());

describe("consulta de compras", () => {
  it("consulta todo el historial en lotes de máximo ocho", async () => {
    const sizes: number[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, options: RequestInit) => {
        const batch = (JSON.parse(String(options.body)) as { tokens: string[] })
          .tokens;
        sizes.push(batch.length);
        return {
          ok: true,
          json: async () => ({ orders: batch.map((token) => ({ token })) }),
        };
      }),
    );
    const orders = await fetchPurchases(
      "a".repeat(32),
      tokens,
      new AbortController().signal,
    );
    expect(sizes).toEqual([8, 8, 1]);
    expect(orders.map((order) => order.token)).toEqual(tokens);
  });

  it("continúa después de un lote inválido y se detiene al encontrar una compra", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ orders: [] }) })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ orders: [{ token: tokens[8] }] }),
      });
    vi.stubGlobal("fetch", fetchMock);
    const orders = await fetchPurchases(
      "a".repeat(32),
      tokens,
      new AbortController().signal,
      true,
    );
    expect(orders).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
