import { describe, expect, it } from "vitest";
import { customerShareText, readyNoticeText, whatsAppLink } from "./whatsapp";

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
});
