import { describe, expect, it } from "vitest";
import { catalogLabels } from "./labels";
import {
  checkBranchOrderSettings,
  parseMenuAddress,
  parseMenuAmounts,
  parseMenuPhone,
} from "./service";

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

describe("importes opcionales del negocio", () => {
  it("trata vacío como cero en anticipo y entrega", () => {
    expect(parseMenuAmounts({})).toEqual({
      ok: true,
      suggestedDepositPercent: 0,
      deliveryFeeCents: 0,
    });
    expect(
      parseMenuAmounts({ suggestedDepositPercent: "", deliveryFee: "" }),
    ).toEqual({ ok: true, suggestedDepositPercent: 0, deliveryFeeCents: 0 });
    expect(
      parseMenuAmounts({ suggestedDepositPercent: "  ", deliveryFee: " " }),
    ).toEqual({ ok: true, suggestedDepositPercent: 0, deliveryFeeCents: 0 });
  });

  it("acepta cero explícito y valores en rango", () => {
    expect(
      parseMenuAmounts({ suggestedDepositPercent: "0", deliveryFee: "0.00" }),
    ).toEqual({ ok: true, suggestedDepositPercent: 0, deliveryFeeCents: 0 });
    expect(
      parseMenuAmounts({ suggestedDepositPercent: "50", deliveryFee: "80.25" }),
    ).toEqual({
      ok: true,
      suggestedDepositPercent: 50,
      deliveryFeeCents: 8025,
    });
    expect(parseMenuAmounts({ suggestedDepositPercent: "100" })).toMatchObject({
      ok: true,
      suggestedDepositPercent: 100,
    });
  });

  it("señala el campo que falla, no un aviso genérico", () => {
    expect(parseMenuAmounts({ suggestedDepositPercent: "101" })).toEqual({
      ok: false,
      error: "invalid_deposit_percent",
    });
    expect(parseMenuAmounts({ suggestedDepositPercent: "-1" })).toEqual({
      ok: false,
      error: "invalid_deposit_percent",
    });
    expect(parseMenuAmounts({ deliveryFee: "abc" })).toEqual({
      ok: false,
      error: "invalid_delivery_fee",
    });
    expect(parseMenuAmounts({ deliveryFee: "1.234" })).toEqual({
      ok: false,
      error: "invalid_delivery_fee",
    });
  });
});

describe("opciones de pedido de la sucursal", () => {
  it("permite transferencia sola con instrucciones", () => {
    expect(
      checkBranchOrderSettings({
        menuCodiEnabled: false,
        menuCashEnabled: false,
        menuTransferEnabled: true,
        menuTransferInstructions: "CLABE 0123456789",
        menuReservationMinutes: 60,
      }),
    ).toEqual({ ok: true, instructions: "CLABE 0123456789" });
  });

  it("exige instrucciones cuando se ofrece transferencia", () => {
    expect(
      checkBranchOrderSettings({
        menuTransferEnabled: true,
        menuTransferInstructions: "   ",
        menuReservationMinutes: 60,
      }),
    ).toEqual({ ok: false, error: "invalid_transfer_instructions" });
  });

  it("valida el tiempo de apartado entre 16 minutos y 30 días", () => {
    expect(checkBranchOrderSettings({ menuReservationMinutes: 15 })).toEqual({
      ok: false,
      error: "invalid_reservation",
    });
    expect(checkBranchOrderSettings({ menuReservationMinutes: 43201 })).toEqual(
      { ok: false, error: "invalid_reservation" },
    );
    expect(
      checkBranchOrderSettings({ menuReservationMinutes: 43200 }),
    ).toMatchObject({ ok: true });
  });

  it("exige al menos una forma de pago", () => {
    expect(
      checkBranchOrderSettings({
        menuCodiEnabled: false,
        menuCashEnabled: false,
        menuTransferEnabled: false,
      }),
    ).toEqual({ ok: false, error: "invalid_payment_options" });
  });

  it("no revisa importes del negocio: son opcionales", () => {
    expect(
      checkBranchOrderSettings({
        menuTransferEnabled: true,
        menuTransferInstructions: "CLABE",
      }),
    ).toMatchObject({ ok: true });
  });
});
