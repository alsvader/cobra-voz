import { describe, expect, it } from "vitest";
import { isValidCostInput, parseCostToCents } from "@/modules/charges/amount";
import { formatMarginPercent, isLoss, marginOf } from "./margin";

describe("costo de adquisición", () => {
  it("acepta cero, que un precio de venta rechazaría", () => {
    expect(parseCostToCents("0")).toEqual({ ok: true, cents: 0 });
    expect(parseCostToCents("0.00")).toEqual({ ok: true, cents: 0 });
    expect(parseCostToCents("$0")).toEqual({ ok: true, cents: 0 });
    expect(isValidCostInput("0")).toBe(true);
  });

  it("reutiliza las reglas de importe para el resto", () => {
    expect(parseCostToCents("30")).toEqual({ ok: true, cents: 3000 });
    expect(parseCostToCents("30.5")).toEqual({ ok: true, cents: 3050 });
    expect(parseCostToCents("1,500.25")).toEqual({ ok: true, cents: 150025 });
    expect(parseCostToCents("999999.99")).toEqual({
      ok: true,
      cents: 99999999,
    });
    expect(parseCostToCents("")).toMatchObject({ error: "empty" });
    expect(parseCostToCents("-5")).toMatchObject({ error: "invalid_format" });
    expect(parseCostToCents("30,50")).toMatchObject({ error: "decimal_comma" });
    expect(parseCostToCents("30.505")).toMatchObject({
      error: "too_many_decimals",
    });
    expect(parseCostToCents("1000000")).toMatchObject({ error: "too_large" });
    expect(isValidCostInput("abc")).toBe(false);
  });
});

describe("margen", () => {
  it("calcula margen y porcentaje con enteros", () => {
    expect(marginOf(6550, 3000)).toEqual({
      marginCents: 3550,
      marginPercent: 54,
    });
    expect(marginOf(5000, 5000)).toEqual({
      marginCents: 0,
      marginPercent: 0,
    });
    expect(marginOf(10000, 0)).toEqual({
      marginCents: 10000,
      marginPercent: 100,
    });
  });

  it("permite vender con pérdida", () => {
    const margin = marginOf(2000, 3000);
    expect(margin?.marginCents).toBe(-1000);
    expect(margin?.marginPercent).toBe(-50);
    expect(isLoss(margin!.marginCents)).toBe(true);
  });

  it("no inventa margen cuando falta el costo", () => {
    expect(marginOf(6550, null)).toBeNull();
    expect(marginOf(6550, undefined)).toBeNull();
  });

  it("protege la división cuando el precio es cero", () => {
    expect(marginOf(0, 0)).toEqual({ marginCents: 0, marginPercent: null });
  });

  it("formatea el porcentaje como es-MX", () => {
    expect(formatMarginPercent(54)).toBe("54 %");
    expect(formatMarginPercent(-50)).toBe("-50 %");
  });
});
