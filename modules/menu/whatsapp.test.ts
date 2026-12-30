import { describe, expect, it } from "vitest";
import {
  customerShareText,
  merchantOrderShareText,
  readyNoticeText,
  whatsAppLink,
} from "./whatsapp";

describe("avisos de WhatsApp", () => {
  it("prepara el pedido para el número de la sucursal y distingue el centavo", () => {
    const text = customerShareText({
      reference: "CV-AABBCCDD",
      branchName: "Centro",
      lines: [{ name: "Taco", quantity: 2 }],
      totalCents: 3000,
      receivedCents: 1,
      statusLabel: "Pago confirmado",
      trackingUrl: "https://cobravoz.test/pedido/abc",
    });
    const href = whatsAppLink("5511111111", text);
    expect(href.startsWith("https://wa.me/525511111111?text=")).toBe(true);
    const decoded = decodeURIComponent(href.split("text=")[1] ?? "");
    expect(decoded).toContain("CV-AABBCCDD");
    expect(decoded).toContain("Total del pedido: $30.00");
    expect(decoded).toContain("Importe liquidado: $0.01");
    expect(decoded).toContain("https://cobravoz.test/pedido/abc");
  });

  it("avisa que está listo al número capturado en el pedido", () => {
    const href = whatsAppLink(
      "5588888888",
      readyNoticeText({
        reference: "CV-AABBCCDD",
        branchName: "Centro",
        trackingUrl: "https://cobravoz.test/pedido/abc",
      }),
    );
    expect(href).toContain("525588888888");
    expect(decodeURIComponent(href)).toContain("está listo");
    expect(decodeURIComponent(href)).toContain("/pedido/abc");
  });

  it("avisa entrega a domicilio sin pedir que lo recojan", () => {
    expect(
      readyNoticeText({
        reference: "CV-123",
        branchName: "Centro",
        trackingUrl: "https://cobravoz.test/pedido/abc",
        deliveryMethod: "delivery",
      }),
    ).toContain("listo para entrega a domicilio");
  });

  it.each([
    ["pending", "Por confirmar"],
    ["confirmed", "Confirmado"],
    ["preparing", "En preparación"],
    ["ready", "Listo para recoger"],
    ["delivered", "Entregado"],
  ] as const)("comparte el estado %s y el saldo", (fulfillment, status) => {
    const text = merchantOrderShareText({
      reference: "CV-123",
      branchName: "Centro",
      fulfillment,
      catalogKind: "menu",
      deliveryMethod: "pickup",
      totalCents: 3000,
      paidCents: 1000,
      paymentMethod: "pending",
      paymentConfirmed: false,
      trackingUrl: "https://cobravoz.test/pedido/abc",
    });
    expect(text).toContain(`Estado: ${status}`);
    expect(text).toContain("Saldo pendiente: $20.00");
    expect(text).toContain("https://cobravoz.test/pedido/abc");
  });

  it("permite elegir destinatario si no hay teléfono y no inventa un saldo CoDi", () => {
    const text = merchantOrderShareText({
      reference: "CV-123",
      branchName: "Centro",
      fulfillment: "ready",
      catalogKind: "catalog",
      deliveryMethod: "delivery",
      totalCents: 3000,
      paidCents: 0,
      paymentMethod: "codi",
      paymentConfirmed: true,
      trackingUrl: "https://cobravoz.test/pedido/abc",
    });
    expect(text).toContain("Listo para entrega a domicilio");
    expect(text).toContain("Pago: Confirmado");
    expect(text).not.toContain("Saldo pendiente:");
    expect(whatsAppLink(null, text)).toContain("https://wa.me/?text=");
  });

  it("incluye entrega, anticipo y método cuando se proporcionan", () => {
    const text = customerShareText({
      reference: "CV-123",
      branchName: "Centro",
      lines: [{ name: "Baguette", quantity: 2, lineTotalCents: 100000 }],
      totalCents: 108000,
      receivedCents: null,
      statusLabel: "Pendiente",
      trackingUrl: "https://cobravoz.test/pedido/abc",
      paymentMethod: "transfer",
      delivery: {
        method: "delivery",
        address: "Calle 1",
        feeCents: 8000,
        suggestedDepositCents: 54000,
      },
    });
    expect(text).toContain("2 Baguette — $1,000.00");
    expect(text).toContain("Dirección: Calle 1");
    expect(text).toContain("Entrega: $80.00");
    expect(text).toContain("Anticipo sugerido: $540.00");
    expect(text).toContain("Método de pago: Transferencia");
  });
});
