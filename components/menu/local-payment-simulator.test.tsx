import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LocalPaymentSimulator } from "./local-payment-simulator";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
const base = {
  token: "test",
  merchantName: "Café",
  branchName: "Centro",
  reference: "CV-123",
  totalCents: 33750,
  paymentStatus: "pending",
  fulfillment: "pending" as const,
  catalogKind: "menu" as const,
  canPay: true,
};
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("simulador local de pedidos", () => {
  it("muestra el resumen y simula el pago pendiente", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true }));
    render(<LocalPaymentSimulator {...base} />);
    expect(
      screen.getByText(
        "No se realiza ningún pago real. Los estados generados son datos de prueba.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("$337.50 MXN")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Volver al seguimiento" }),
    ).toHaveAttribute("href", "/pedido/test");
    fireEvent.click(screen.getByRole("button", { name: "Simular pago" }));
    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(fetch).toHaveBeenCalledWith(
      "/api/pedido/test/simulador",
      expect.objectContaining({ body: JSON.stringify({ action: "pay" }) }),
    );
  });

  it.each([
    ["confirmed", "Confirmado", "Simular en preparación", "preparing"],
    ["preparing", "En preparación", "Simular listo para entregar", "ready"],
    ["ready", "Listo para entregar", "Simular entregado", "delivered"],
  ] as const)(
    "presenta y avanza el pedido %s",
    async (fulfillment, label, actionLabel, action) => {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true }));
      render(
        <LocalPaymentSimulator
          {...base}
          paymentStatus="paid"
          canPay={false}
          fulfillment={fulfillment}
        />,
      );
      expect(screen.getByText(label)).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: actionLabel }));
      await waitFor(() => expect(refresh).toHaveBeenCalled());
      expect(fetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ body: JSON.stringify({ action }) }),
      );
    },
  );

  it("muestra el estado entregado y anuncia errores de simulación", async () => {
    const { rerender } = render(
      <LocalPaymentSimulator
        {...base}
        paymentStatus="paid"
        canPay={false}
        fulfillment="delivered"
      />,
    );
    expect(
      screen.getByText("El pedido de prueba está entregado."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false }));
    rerender(<LocalPaymentSimulator {...base} />);
    fireEvent.click(screen.getByRole("button", { name: "Simular pago" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No se completó la prueba",
    );
  });
});
