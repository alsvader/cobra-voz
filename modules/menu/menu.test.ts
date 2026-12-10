import { describe, expect, it } from "vitest";
import { catalogLabels } from "./labels";
import { parseMenuAddress, parseMenuPhone } from "./service";

describe("textos del menú", () => {
  it("cambia el nombre según el giro", () => {
    expect(catalogLabels("menu").publish).toBe("Publicar menú digital");
    expect(catalogLabels("menu").board).toBe("Comandas");
    expect(catalogLabels("catalog").publish).toBe("Publicar catálogo digital");
    expect(catalogLabels("catalog").board).toBe("Pedidos");
  });
});

describe("teléfono y dirección del menú", () => {
  it("acepta vacío y un celular de 10 dígitos", () => {
    expect(parseMenuPhone("")).toEqual({ ok: true, phone: null });
    expect(parseMenuPhone("55 1234-5678")).toEqual({
      ok: true,
      phone: "5512345678",
    });
  });

  it("rechaza un número incompleto", () => {
    expect(parseMenuPhone("551234")).toEqual({
      ok: false,
      error: "invalid_phone",
    });
  });

  it("acepta dirección vacía y rechaza una demasiado corta", () => {
    expect(parseMenuAddress("  ")).toEqual({ ok: true, address: null });
    expect(parseMenuAddress("Calle Reforma 12")).toEqual({
      ok: true,
      address: "Calle Reforma 12",
    });
    expect(parseMenuAddress("x")).toEqual({
      ok: false,
      error: "invalid_address",
    });
  });
});
