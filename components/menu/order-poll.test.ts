import { describe, expect, it } from "vitest";
import { shouldPollOrder } from "@/modules/menu/order-poll";

describe("actualización del seguimiento", () => {
  it("mantiene la actualización hasta que se entregue un pedido pagado", () => {
    expect(
      shouldPollOrder({
        paymentStatus: "waiting_payment",
        catalogKind: "menu",
        fulfillment: "pending",
      }),
    ).toBe(true);
    expect(
      shouldPollOrder({
        paymentStatus: "paid",
        catalogKind: "menu",
        fulfillment: "preparing",
      }),
    ).toBe(true);
    expect(
      shouldPollOrder({
        paymentStatus: "paid",
        catalogKind: "menu",
        fulfillment: "ready",
      }),
    ).toBe(true);
    expect(
      shouldPollOrder({
        paymentStatus: "paid",
        catalogKind: "menu",
        fulfillment: "delivered",
      }),
    ).toBe(false);
    expect(
      shouldPollOrder({
        paymentStatus: "paid",
        catalogKind: "catalog",
        fulfillment: "confirmed",
      }),
    ).toBe(false);
  });
});
