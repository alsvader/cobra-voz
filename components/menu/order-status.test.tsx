import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import type { TrackedOrder } from "@/modules/menu/tracking";
import {
  parseStoredOrders,
  storedOrdersKey,
} from "@/modules/menu/stored-orders";
import { OrderStatus } from "./order-status";

const order: TrackedOrder = {
  accessToken: "a".repeat(32),
  createdAt: "2026-12-25T12:00:00.000Z",
  reference: "CV-12345678",
  merchantName: "Café",
  catalogKind: "menu",
  branchName: "Centro",
  address: null,
  lines: [
    {
      name: "Café",
      quantity: 2,
      unitPriceCents: 5500,
      lineTotalCents: 11000,
      photoUrl: "/api/m/publico/foto/producto",
    },
    {
      name: "Pan",
      quantity: 1,
      unitPriceCents: 4500,
      lineTotalCents: 4500,
      photoUrl: null,
    },
  ],
  totalCents: 15500,
  receivedCents: null,
  paymentStatus: "waiting_payment",
  paymentUrl: "https://example.com/pago",
  fulfillment: "pending",
  businessWhatsapp: null,
  menuPath: "/m/cafe?sucursal=branch-1",
};

describe("seguimiento del pedido", () => {
  beforeEach(() => window.localStorage.clear());

  it("guarda en este navegador un seguimiento válido al abrirlo", () => {
    const code = "b".repeat(32);
    render(
      <OrderStatus
        order={{ ...order, menuPath: `/m/${code}?sucursal=centro` }}
        trackingUrl="https://example.com/pedido"
      />,
    );
    expect(
      parseStoredOrders(window.localStorage.getItem(storedOrdersKey(code))),
    ).toMatchObject([
      {
        token: order.accessToken,
        reference: order.reference,
        totalCents: order.totalCents,
      },
    ]);
  });

  it("destaca el estado actual con el verde intenso", () => {
    const { container } = render(
      <OrderStatus
        order={{ ...order, paymentStatus: "paid", fulfillment: "preparing" }}
        trackingUrl="https://example.com/pedido"
      />,
    );
    const current = container.querySelector('[aria-current="step"]');
    expect(current).toHaveTextContent("En preparación");
    expect(current).toHaveClass("bg-status-success", "text-white");
  });

  it("regresa al menú o a mis pedidos según el origen", () => {
    const view = render(
      <OrderStatus order={order} trackingUrl="https://example.com/pedido" />,
    );
    expect(
      screen.getByRole("link", { name: "Volver al menú" }),
    ).toHaveAttribute("href", order.menuPath);
    view.rerender(
      <OrderStatus
        order={order}
        trackingUrl="https://example.com/pedido"
        purchasesPath="/m/cafe/compras?sucursal=branch-1"
      />,
    );
    expect(
      screen.getByRole("link", { name: "Volver a mis pedidos" }),
    ).toHaveAttribute("href", "/m/cafe/compras?sucursal=branch-1");
  });

  it("usa la foto pública y conserva un marcador si no existe o deja de estar publicada", () => {
    const { container } = render(
      <OrderStatus order={order} trackingUrl="https://example.com/pedido" />,
    );
    const image = container.querySelector("img");
    expect(image).toHaveAttribute("src", "/api/m/publico/foto/producto");
    expect(
      screen.getByText("Café", { selector: "strong" }),
    ).toBeInTheDocument();
    expect(container.querySelectorAll(".lucide-image-off")).toHaveLength(1);
    fireEvent.error(image!);
    expect(container.querySelector("img")).not.toBeInTheDocument();
    expect(container.querySelectorAll(".lucide-image-off")).toHaveLength(2);
    expect(screen.getByText("$155.00 MXN")).toBeInTheDocument();
  });
});
