import { describe, expect, it } from "vitest";
import {
  businessDayRange,
  businessMonthRange,
  businessWeekRange,
  resolveTimeZone,
} from "./business-day";

describe("businessDayRange", () => {
  it("en Ciudad de México el día empieza a las 06:00 UTC", () => {
    const range = businessDayRange(
      "America/Mexico_City",
      new Date("2026-11-15T18:00:00.000Z"),
    );

    expect(range.timeZone).toBe("America/Mexico_City");
    expect(range.start.toISOString()).toBe("2026-11-15T06:00:00.000Z");
    expect(range.end.toISOString()).toBe("2026-11-16T06:00:00.000Z");
  });

  it("antes de las 06:00 UTC todavía es el día anterior en México", () => {
    const range = businessDayRange(
      "America/Mexico_City",
      new Date("2026-11-15T05:30:00.000Z"),
    );

    expect(range.start.toISOString()).toBe("2026-11-14T06:00:00.000Z");
    expect(range.end.toISOString()).toBe("2026-11-15T06:00:00.000Z");
  });

  it("una zona desconocida cae en America/Mexico_City", () => {
    expect(resolveTimeZone("No/Existe")).toBe("America/Mexico_City");
    expect(resolveTimeZone(null)).toBe("America/Mexico_City");
  });
});

describe("businessWeekRange", () => {
  it("el domingo 15 de noviembre pertenece a la semana que empezó el lunes 9", () => {
    const range = businessWeekRange(
      "America/Mexico_City",
      new Date("2026-11-15T18:00:00.000Z"),
    );

    expect(range.start.toISOString()).toBe("2026-11-09T06:00:00.000Z");
    expect(range.end.toISOString()).toBe("2026-11-16T06:00:00.000Z");
  });

  it("antes del lunes a las 06:00 UTC sigue siendo la semana anterior", () => {
    const range = businessWeekRange(
      "America/Mexico_City",
      new Date("2026-11-09T05:30:00.000Z"),
    );

    expect(range.start.toISOString()).toBe("2026-11-02T06:00:00.000Z");
    expect(range.end.toISOString()).toBe("2026-11-09T06:00:00.000Z");
  });
});

describe("businessMonthRange", () => {
  it("en noviembre el mes anterior es octubre y el previo es septiembre", () => {
    const now = new Date("2026-11-15T18:00:00.000Z");

    expect(businessMonthRange("America/Mexico_City", now, 0)).toMatchObject({
      start: new Date("2026-11-01T06:00:00.000Z"),
      end: new Date("2026-12-01T06:00:00.000Z"),
      monthLabel: "noviembre",
    });
    expect(businessMonthRange("America/Mexico_City", now, 1)).toMatchObject({
      start: new Date("2026-10-01T06:00:00.000Z"),
      end: new Date("2026-11-01T06:00:00.000Z"),
      monthLabel: "octubre",
    });
    expect(businessMonthRange("America/Mexico_City", now, 2)).toMatchObject({
      start: new Date("2026-09-01T06:00:00.000Z"),
      end: new Date("2026-10-01T06:00:00.000Z"),
      monthLabel: "septiembre",
    });
  });

  it("en enero el mes anterior y el previo cruzan al año pasado", () => {
    const now = new Date("2026-01-15T18:00:00.000Z");

    expect(businessMonthRange("America/Mexico_City", now, 1)).toMatchObject({
      year: 2025,
      month: 12,
      start: new Date("2025-12-01T06:00:00.000Z"),
      end: new Date("2026-01-01T06:00:00.000Z"),
      monthLabel: "diciembre",
    });
    expect(businessMonthRange("America/Mexico_City", now, 2)).toMatchObject({
      year: 2025,
      month: 11,
      start: new Date("2025-11-01T06:00:00.000Z"),
      end: new Date("2025-12-01T06:00:00.000Z"),
      monthLabel: "noviembre",
    });
  });
});
