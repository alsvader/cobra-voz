import { describe, expect, it } from "vitest";
import { parsePeyPaymentNotice } from "./schema";

const notice = {
  type: "codi.qr.payment_received",
  transactionId: "tx-1",
  codiQrId: "qr-1",
  amount: "150.50",
  numRef: 1234567,
  bankAccountId: "acct-1",
  paidAt: "2026-11-15T18:00:00.000Z",
};

describe("parsePeyPaymentNotice", () => {
  it("convierte el importe de texto a centavos, sin punto flotante", () => {
    const parsed = parsePeyPaymentNotice(notice);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.notice.amountCents).toBe(15050);
    expect(parsed.notice.paidAt.toISOString()).toBe("2026-11-15T18:00:00.000Z");
  });

  it("acepta el aviso documentado: pesos numéricos, numRef texto y datePaid", () => {
    const parsed = parsePeyPaymentNotice({
      type: "codi.qr.payment_received",
      transactionId: "01M3QR8H0RH0XBCKYYD242YXNV",
      codiQrId: "35a13c183a",
      amount: 0.01,
      apiKeyId: "01M3QMMR6X9CBVDY1SF3G8QWNW",
      bankAccountId: "01JBAVWE4NS5TGXHWGMX3KH23Q",
      concept: "(dev) Order 345",
      datePaid: 1790724818,
      metadata: { externalMetadata: { chargeId: "abc" } },
      numRef: "34567",
    });

    expect(parsed.ok).toBe(true);
    if (!parsed.ok || parsed.notice.kind !== "qr") return;
    expect(parsed.notice.amountCents).toBe(1);
    expect(parsed.notice.numRef).toBe(34567);
    expect(parsed.notice.concept).toBe("(dev) Order 345");
    expect(parsed.notice.paidAt).toEqual(new Date(1790724818 * 1000));
  });

  it("acepta el aviso de notificación sin codiQrId", () => {
    const parsed = parsePeyPaymentNotice({
      type: "codi.pn.payment_received",
      transactionId: "01M3QR5E7XHXMNZDEPFH3JAWS0",
      amount: 0.01,
      bankAccountId: "01JBAVWE4NS5TGXHWGMX3KH23Q",
      concept: "(dev) Order 45",
      datePaid: 1790724758,
      metadata: {
        externalMetadata: { chargeId: "5f0d9f0e-8c3a-4e0e-9d7e-0c1f7c8c2a11" },
      },
      numRef: "4567",
    });

    expect(parsed.ok).toBe(true);
    if (!parsed.ok || parsed.notice.kind !== "pn") return;
    expect(parsed.notice.transactionId).toBe("01M3QR5E7XHXMNZDEPFH3JAWS0");
    expect(parsed.notice.amountCents).toBe(1);
    expect(parsed.notice.numRef).toBe(4567);
    expect(parsed.notice.concept).toBe("(dev) Order 45");
    expect(parsed.notice.chargeId).toBe("5f0d9f0e-8c3a-4e0e-9d7e-0c1f7c8c2a11");
  });

  it("un enlace pagado usa la base para el cobro y el total liquidado", () => {
    const parsed = parsePeyPaymentNotice({
      type: "payment_link.status_updated",
      paymentLinkId: "01LINK",
      status: "paid",
      clientReferenceId: "5f0d9f0e-8c3a-4e0e-9d7e-0c1f7c8c2a11",
      transactions: [
        {
          transactionId: "01TX",
          amount: 118.5,
          datePaid: 1790724818,
          amountBreakdown: { base: 100, tip: 15, fee: 3.5 },
        },
      ],
    });

    expect(parsed.ok).toBe(true);
    if (!parsed.ok || parsed.notice.kind !== "link") return;
    expect(parsed.notice.settles).toBe(true);
    expect(parsed.notice.amountCents).toBe(11850);
    expect(parsed.notice.baseCents).toBe(10000);
    expect(parsed.notice.chargeId).toBe("5f0d9f0e-8c3a-4e0e-9d7e-0c1f7c8c2a11");
  });

  it("recorta el concepto y no usa la descripción de metadata", () => {
    const trimmed = parsePeyPaymentNotice({
      ...notice,
      concept: "  Café  ",
      metadata: { description: "No usar" },
    });
    expect(trimmed.ok).toBe(true);
    if (!trimmed.ok || trimmed.notice.kind !== "qr") return;
    expect(trimmed.notice.concept).toBe("Café");

    const ignored = parsePeyPaymentNotice({
      ...notice,
      metadata: { description: "No usar" },
    });
    expect(ignored.ok).toBe(true);
    if (!ignored.ok || ignored.notice.kind !== "qr") return;
    expect(ignored.notice.concept).toBeNull();
  });

  it("un concepto vacío o demasiado largo no rechaza el pago", () => {
    const empty = parsePeyPaymentNotice({ ...notice, concept: "   " });
    const long = parsePeyPaymentNotice({
      ...notice,
      concept: "x".repeat(141),
    });
    expect(empty.ok).toBe(true);
    expect(long.ok).toBe(true);
    if (!empty.ok || empty.notice.kind !== "qr") return;
    if (!long.ok || long.notice.kind !== "qr") return;
    expect(empty.notice.concept).toBeNull();
    expect(long.notice.concept).toBeNull();
    expect(long.notice.numRef).toBe(notice.numRef);
  });

  it("un enlace pendiente no cierra el cobro", () => {
    const parsed = parsePeyPaymentNotice({
      type: "payment_link.status_updated",
      paymentLinkId: "01LINK",
      status: "pending",
    });
    expect(parsed.ok).toBe(true);
    if (!parsed.ok || parsed.notice.kind !== "link") return;
    expect(parsed.notice.settles).toBe(false);
  });

  it("rechaza un tipo distinto, un importe vacío y centavos de más", () => {
    expect(parsePeyPaymentNotice({ ...notice, type: "otro" }).ok).toBe(false);
    expect(parsePeyPaymentNotice({ ...notice, amount: "0" }).ok).toBe(false);
    expect(parsePeyPaymentNotice({ ...notice, amount: 0 }).ok).toBe(false);
    expect(parsePeyPaymentNotice({ ...notice, amount: "150.501" }).ok).toBe(
      false,
    );
    expect(parsePeyPaymentNotice({ ...notice, amount: 10.555 }).ok).toBe(false);
    expect(parsePeyPaymentNotice({ ...notice, paidAt: undefined }).ok).toBe(
      false,
    );
  });
});
