import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { KitchenCard } from "@/modules/menu/kitchen";
import { KitchenBoard } from "./kitchen-board";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

describe("tablero de comandas", () => {
  it("muestra cuándo se recibió un pedido pendiente", () => {
    const card: KitchenCard = {
      id: "order-1",
      reference: "ABC123",
      branchName: "Centro",
      lines: [],
      createdAt: "2026-12-12T18:30:00.000Z",
      createdAtLabel: "12 dic 2026, 12:30 p.m.",
      confirmedAt: "2026-12-12T18:30:00.000Z",
      waitingMinutes: 5,
      fulfillment: "pending",
      customerWhatsapp: null,
      customerName: "Ana",
      accessToken: null,
      origin: "comanda_caja",
      paymentConfirmed: false,
      manualPaymentReview: false,
      paymentMethod: "pending",
      totalCents: 1000,
      paidCents: 0,
      deliveryMethod: "pickup",
      deliveryAddress: null,
      payments: [],
    };
    render(
      <KitchenBoard
        kind="menu"
        cards={[card]}
        appUrl="https://example.test"
        initialTab="pending"
      />,
    );
    const labels = screen.getAllByText("12 dic 2026, 12:30 p.m.");
    expect(labels.length).toBeGreaterThan(0);
    expect(labels[0]).toHaveAttribute("datetime", card.createdAt);
    expect(labels[0].parentElement).toHaveTextContent("Recibido:");
  });
  it("permite compartir un pedido pendiente sin teléfono capturado", () => {
    const card: KitchenCard = {
      id: "order-2",
      reference: "CV-123",
      branchName: "Centro",
      lines: [],
      createdAt: "2026-12-12T18:30:00.000Z",
      createdAtLabel: "12 dic 2026, 12:30 p.m.",
      confirmedAt: "2026-12-12T18:30:00.000Z",
      waitingMinutes: 5,
      fulfillment: "pending",
      customerWhatsapp: null,
      customerName: "Ana",
      accessToken: "a".repeat(32),
      origin: "comanda_caja",
      paymentConfirmed: false,
      manualPaymentReview: false,
      paymentMethod: "pending",
      totalCents: 1000,
      paidCents: 300,
      deliveryMethod: "pickup",
      deliveryAddress: null,
      payments: [],
    };
    render(
      <KitchenBoard
        kind="menu"
        cards={[card]}
        appUrl="https://example.test"
        initialTab="pending"
      />,
    );
    const link = screen.getAllByRole("link", {
      name: "Compartir por WhatsApp",
    })[0];
    const href = decodeURIComponent(link.getAttribute("href") ?? "");
    expect(href).toContain("https://wa.me/?text=");
    expect(href).toContain("Estado: Por confirmar");
    expect(href).toContain("Saldo pendiente: $7.00");
    expect(href).toContain(`https://example.test/pedido/${card.accessToken}`);
  });
});
