import { describe, expect, it } from "vitest";
import {
  monthCutChoices,
  parseMonthCut,
  parseMovementPeriod,
  parseMovementStatus,
  parseSalesPage,
  salesApiPath,
  salesFilterPath,
  salesListPath,
  salesReturnPath,
  salesDetailPath,
} from "./filter";

describe("parseMovementStatus", () => {
  it("acepta cada estado y trata lo demás como todos", () => {
    expect(parseMovementStatus("paid")).toBe("paid");
    expect(parseMovementStatus("qr_uncertain")).toBe("qr_uncertain");
    expect(parseMovementStatus("created")).toBe("created");
    expect(parseMovementStatus(null)).toBeNull();
    expect(parseMovementStatus("pagado")).toBeNull();
    expect(parseMovementStatus("")).toBeNull();
  });
});

describe("periodo y página", () => {
  it("un valor desconocido es todos, el mes en curso y la página 1", () => {
    expect(parseMovementPeriod("hoy")).toBe("hoy");
    expect(parseMovementPeriod("semana")).toBe("semana");
    expect(parseMovementPeriod(null)).toBe("todos");
    expect(parseMovementPeriod("año")).toBe("todos");
    expect(parseMonthCut("anterior")).toBe("anterior");
    expect(parseMonthCut("previo")).toBe("previo");
    expect(parseMonthCut("otro")).toBe("actual");
    expect(parseSalesPage("3")).toBe(3);
    expect(parseSalesPage("0")).toBe(1);
    expect(parseSalesPage("2.5")).toBe(1);
    expect(parseSalesPage(null)).toBe(1);
  });

  it("el corte del mes nombra el mes en curso, el anterior y el previo", () => {
    expect(
      monthCutChoices(
        "America/Mexico_City",
        new Date("2026-11-15T18:00:00.000Z"),
      ).map((choice) => choice.label),
    ).toEqual([
      "Este mes · noviembre",
      "Anterior · octubre",
      "Previo · septiembre",
    ]);
  });
});

describe("rutas del filtro", () => {
  it("Todos no lleva parámetro y un estado sí", () => {
    expect(salesFilterPath(null)).toBe("/ventas");
    expect(salesFilterPath("qr_uncertain")).toBe("/ventas?estado=qr_uncertain");
  });

  it("la lista conserva estado y periodo, y omite la primera página", () => {
    expect(
      salesListPath({ status: "paid", period: "mes", cut: "anterior" }),
    ).toBe("/ventas?estado=paid&periodo=mes&corte=anterior");
    expect(salesListPath({ period: "hoy", page: 2 })).toBe(
      "/ventas?periodo=hoy&pagina=2",
    );
    expect(salesListPath()).toBe("/ventas");
    expect(salesApiPath({ status: "paid", period: "todos", page: 2 })).toBe(
      "/api/sales?estado=paid&pagina=2",
    );
  });
});

describe("regreso del detalle", () => {
  it("conserva filtros, alcance y ambas páginas en rutas locales", () => {
    const detail = salesDetailPath("abc", {
      status: "paid",
      period: "mes",
      cut: "anterior",
      page: 3,
      scope: "negocio",
      manualPage: 2,
    });
    const query = new URL(detail, "https://example.test").searchParams;
    expect(salesReturnPath(Object.fromEntries(query))).toBe(
      "/ventas?estado=paid&periodo=mes&corte=anterior&pagina=3&alcance=negocio&abonosPagina=2",
    );
  });
  it("descarta entradas no reconocidas y URLs arbitrarias", () => {
    expect(
      salesReturnPath({
        estado: "https://evil.test",
        periodo: "//evil.test",
        pagina: "-1",
        alcance: "https://evil.test",
      }),
    ).toBe("/ventas");
  });
});
