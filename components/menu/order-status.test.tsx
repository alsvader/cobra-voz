import { fireEvent, render, screen, within } from "@testing-library/react";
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

  it("mantiene las acciones de compartir junto al estado del pedido pendiente", () => {
    render(
      <OrderStatus
        order={{ ...order, businessWhatsapp: "5512345678" }}
        trackingUrl="https://example.com/pedido"
      />,
    );
    const status = screen.getByRole("region", {
      name: "Estado del pago y pedido",
    });
    expect(
      within(status).getByRole("button", {
        name: "Copiar enlace de seguimiento",
      }),
    ).toBeInTheDocument();
    expect(
      within(status).getByRole("link", { name: "Enviar pedido por WhatsApp" }),
    ).toBeInTheDocument();
  });

  it("ofrece navegación por sucursal, carrito y compras sin cambiar el borrador", () => {
    const code = "b".repeat(32);
    const key = `cobravoz.carrito.${code}.branch-1`;
    window.localStorage.setItem(key, JSON.stringify({ producto: 2 }));
    const { container } = render(
      <OrderStatus
        order={{
          ...order,
          menuPath: `/m/${code}?sucursal=branch-1`,
          menuBranches: [
            { id: "branch-1", name: "Centro" },
            { id: "branch-2", name: "Norte" },
          ],
        }}
        trackingUrl="https://example.com/pedido"
      />,
    );
    const desktopNav = container.querySelector(
      'nav[aria-label="Navegación del seguimiento"]',
    ) as HTMLElement;
    const desktopMenu = within(desktopNav).getByRole("link", { name: "Menú" });
    const desktopPurchases = within(desktopNav).getByRole("link", {
      name: "Mis compras",
    });
    const desktopCart = within(desktopNav).getByRole("link", {
      name: "Tu pedido (2)",
    });
    expect(
      desktopMenu.compareDocumentPosition(desktopPurchases) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      desktopPurchases.compareDocumentPosition(desktopCart) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Abrir menú" }));
    const mobileNav = container.querySelector(
      "#seguimiento-navegacion",
    ) as HTMLElement;
    expect(
      within(mobileNav).getByRole("link", { name: /Norte/ }),
    ).toHaveAttribute("href", `/m/${code}?sucursal=branch-2`);
    expect(
      within(mobileNav).getByRole("link", { name: "Tu pedido (2)" }),
    ).toHaveAttribute("href", `/m/${code}?sucursal=branch-1&vista=pedido`);
    expect(
      within(mobileNav).getByRole("link", { name: "Mis compras" }),
    ).toHaveAttribute("href", `/m/${code}/compras?sucursal=branch-1`);
    const links = Array.from(mobileNav.querySelectorAll("a"));
    expect(
      links.findIndex((link) => link.textContent?.includes("Menú")),
    ).toBeLessThan(
      links.findIndex((link) => link.textContent?.includes("Mis compras")),
    );
    expect(
      links.findIndex((link) => link.textContent?.includes("Mis compras")),
    ).toBeLessThan(
      links.findIndex((link) => link.textContent?.includes("Tu pedido")),
    );
    expect(window.localStorage.getItem(key)).toBe(
      JSON.stringify({ producto: 2 }),
    );
    fireEvent.keyDown(document, { key: "Escape" });
    expect(
      container.querySelector("#seguimiento-navegacion"),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Abrir menú" })).toHaveFocus();
  });

  it("deshabilita el acceso al carrito cuando no hay borrador", () => {
    render(
      <OrderStatus order={order} trackingUrl="https://example.com/pedido" />,
    );
    expect(
      screen.getByRole("button", { name: "Tu pedido (0)" }),
    ).toBeDisabled();
  });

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

  it("distingue pago pendiente, revisión y enlace vencido sin inventar el progreso", () => {
    const view = render(
      <OrderStatus order={order} trackingUrl="https://example.com/pedido" />,
    );
    expect(screen.getByText("Pago pendiente")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Continuar al pago" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("list", { name: "Progreso del pedido" }),
    ).not.toBeInTheDocument();
    view.rerender(
      <OrderStatus
        order={{ ...order, paymentStatus: "incident", paymentUrl: null }}
        trackingUrl="https://example.com/pedido"
      />,
    );
    expect(screen.getByText("Pago en revisión")).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Continuar al pago" }),
    ).not.toBeInTheDocument();
    view.rerender(
      <OrderStatus
        order={{ ...order, paymentStatus: "expired", paymentUrl: null }}
        trackingUrl="https://example.com/pedido"
      />,
    );
    expect(screen.getByText("Enlace de pago vencido")).toBeInTheDocument();
    expect(screen.getByText(/ya no está vigente/)).toBeInTheDocument();
  });

  it("mantiene la marca y el contexto sin mostrar la portada en seguimiento", () => {
    const { container } = render(
      <OrderStatus
        order={{ ...order, logoUrl: "/logo", bannerUrl: "/banner" }}
        trackingUrl="https://example.com/pedido"
      />,
    );
    expect(
      container.querySelector('img[src="/banner"]'),
    ).not.toBeInTheDocument();
    fireEvent.error(screen.getByAltText("Logo de Café"));
    expect(screen.getByText("Café", { selector: "span" })).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "Pedido #CV-12345678" }),
    ).toBeVisible();
    expect(screen.getByText("Café · Centro")).toBeInTheDocument();
  });

  it("distingue el total comercial del importe recibido en el piloto", () => {
    render(
      <OrderStatus
        order={{
          ...order,
          totalCents: 15500,
          receivedCents: 1,
          paymentStatus: "paid",
          paymentMethod: "codi",
          paymentUrl: null,
          fulfillment: "confirmed",
        }}
        trackingUrl="https://example.com/pedido"
      />,
    );
    const status = screen.getByRole("region", {
      name: "Estado del pago y pedido",
    });
    const products = screen.getByRole("region", {
      name: "Productos del pedido",
    });
    expect(within(status).getByText(/Importe recibido:/)).toHaveTextContent(
      "$0.01 MXN",
    );
    expect(within(products).getByText("$155.00 MXN")).toBeInTheDocument();
    expect(
      within(status).queryByRole("link", { name: "Continuar al pago" }),
    ).not.toBeInTheDocument();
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
    expect(screen.getAllByText("Sin foto")).toHaveLength(1);
    fireEvent.error(image!);
    expect(container.querySelector("img")).not.toBeInTheDocument();
    expect(screen.getAllByText("Sin foto")).toHaveLength(2);
    expect(screen.getAllByText("$155.00 MXN").length).toBeGreaterThan(0);
  });
});
