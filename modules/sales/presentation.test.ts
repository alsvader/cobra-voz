import { describe, expect, it } from "vitest";
import { movementPayerRows, payerNotesForDetail } from "./presentation";

describe("payerNotesForDetail", () => {
  it("sin pago solo muestra lo que escribió el comercio", () => {
    expect(
      payerNotesForDetail({
        merchantConcept: "Café",
        merchantNumRef: 1234,
        payment: null,
      }),
    ).toEqual({ concept: "Café", numRef: 1234 });
    expect(
      payerNotesForDetail({
        merchantConcept: null,
        merchantNumRef: null,
        payment: null,
      }),
    ).toEqual({ concept: null, numRef: null });
  });

  it("con pago usa el aviso y, si no trajo concepto, el escrito", () => {
    expect(
      payerNotesForDetail({
        merchantConcept: null,
        merchantNumRef: null,
        payment: { concept: "Cobro CV-ABC", numRef: 34567 },
      }),
    ).toEqual({ concept: "Cobro CV-ABC", numRef: 34567 });
    expect(
      payerNotesForDetail({
        merchantConcept: "Café",
        merchantNumRef: null,
        payment: { concept: null, numRef: 123456 },
      }),
    ).toEqual({ concept: "Café", numRef: 123456 });
  });
});

describe("movementPayerRows", () => {
  it("muestra concepto y referencia solo cuando hay valor", () => {
    expect(
      movementPayerRows({ concept: "Café de la mañana", numRef: 1234 }),
    ).toEqual([
      ["Concepto", "Café de la mañana"],
      ["Referencia numérica", "1234"],
    ]);
    expect(
      movementPayerRows({ concept: null, numRef: null }).join(" "),
    ).not.toMatch(/Cobro CV-|Concepto|Referencia numérica/);
  });

  it("la referencia 0 se muestra", () => {
    expect(movementPayerRows({ concept: null, numRef: 0 })).toEqual([
      ["Referencia numérica", "0"],
    ]);
  });
});
