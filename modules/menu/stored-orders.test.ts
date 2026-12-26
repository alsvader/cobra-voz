import { beforeEach, describe, expect, it } from "vitest";
import {
  parseStoredOrders,
  rememberStoredOrder,
  rememberViewedOrder,
  storedOrderTokens,
  storedOrdersKey,
} from "./stored-orders";

const code = "a".repeat(32);
const entry = (index: number) => ({
  token: index.toString(16).padStart(32, "0"),
  reference: null,
  totalCents: 100,
  at: index,
});

describe("historial de compras local", () => {
  beforeEach(() => window.localStorage.clear());

  it("conserva más de ocho compras sin duplicarlas", () => {
    for (let index = 0; index < 12; index++)
      rememberStoredOrder(code, entry(index));
    rememberStoredOrder(code, entry(11));
    const orders = parseStoredOrders(
      window.localStorage.getItem(storedOrdersKey(code)),
    );
    expect(orders).toHaveLength(12);
    expect(orders[0].token).toBe(entry(11).token);
    expect(orders.at(-1)?.token).toBe(entry(0).token);
  });

  it("guarda un seguimiento nuevo sin reordenar uno ya conocido", () => {
    rememberStoredOrder(code, entry(1));
    rememberStoredOrder(code, entry(2));
    rememberViewedOrder(code, entry(1));
    expect(storedOrderTokens(code)).toEqual([entry(2).token, entry(1).token]);
    rememberViewedOrder(code, entry(3));
    expect(storedOrderTokens(code)).toEqual([
      entry(3).token,
      entry(2).token,
      entry(1).token,
    ]);
  });
});
