import { describe, expect, it } from "vitest";
import { menuOrderAmounts } from "./order-amounts";

describe("importes del pedido", () => {
  it("incluye la entrega en el total y el anticipo sugerido", () => {
    expect(
      menuOrderAmounts({
        subtotalCents: 100000,
        deliveryFeeCents: 8000,
        delivery: true,
        suggestedDepositPercent: 50,
      }),
    ).toEqual({
      subtotalCents: 100000,
      deliveryFeeCents: 8000,
      totalCents: 108000,
      suggestedDepositCents: 54000,
    });
  });
  it("no cobra entrega al recoger y redondea el anticipo al centavo", () => {
    expect(
      menuOrderAmounts({
        subtotalCents: 101,
        deliveryFeeCents: 8000,
        delivery: false,
        suggestedDepositPercent: 50,
      }),
    ).toEqual({
      subtotalCents: 101,
      deliveryFeeCents: 0,
      totalCents: 101,
      suggestedDepositCents: 51,
    });
  });
  it("rechaza importes y porcentajes inválidos", () => {
    expect(() =>
      menuOrderAmounts({
        subtotalCents: 100,
        deliveryFeeCents: -1,
        delivery: true,
        suggestedDepositPercent: 50,
      }),
    ).toThrow(RangeError);
    expect(() =>
      menuOrderAmounts({
        subtotalCents: 100,
        deliveryFeeCents: 0,
        delivery: false,
        suggestedDepositPercent: 101,
      }),
    ).toThrow(RangeError);
  });
});
