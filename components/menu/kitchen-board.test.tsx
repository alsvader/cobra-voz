import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { KitchenCard } from "@/modules/menu/kitchen";
import { KitchenBoard } from "./kitchen-board";

const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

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
    expect(
      screen.queryByText("12 dic 2026, 12:30 p.m."),
    ).not.toBeInTheDocument();
    fireEvent.click(
      screen.getAllByRole("button", { name: "Ver detalle de ABC123" })[0],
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
    fireEvent.click(
      screen.getAllByRole("button", { name: "Ver detalle de CV-123" })[0],
    );
    const link = screen.getAllByRole("link", {
      name: "Compartir por WhatsApp",
    })[0];
    const href = decodeURIComponent(link.getAttribute("href") ?? "");
    expect(href).toContain("https://wa.me/?text=");
    expect(href).toContain("Estado: Por confirmar");
    expect(href).toContain("Saldo pendiente: $7.00");
    expect(href).toContain(`https://example.test/pedido/${card.accessToken}`);
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    const dialog = screen.getByRole("dialog", { name: "Detalle de comanda" });
    const input = within(dialog).getByLabelText("Importe recibido");
    const submit = within(dialog).getByRole("button", {
      name: "Registrar pago",
    });
    expect(submit).toBeDisabled();
    fireEvent.change(input, { target: { value: "abc" } });
    expect(input).toHaveValue("");
    expect(submit).toBeDisabled();
    fireEvent.change(input, { target: { value: "12,50" } });
    expect(input).toHaveValue("12.50");
    expect(submit).toBeEnabled();
    fireEvent.change(input, { target: { value: "12.500" } });
    expect(input).toHaveValue("12.50");
    fireEvent.change(input, { target: { value: "" } });
    expect(submit).toBeDisabled();
  });
  it("conserva el intento incierto al cerrar el detalle sin sessionStorage", async () => {
    const card: KitchenCard = {
      id: "payment-order",
      reference: "CV-PAGO",
      branchName: "Centro",
      lines: [{ name: "Café", quantity: 1 }],
      createdAt: "2026-12-12T18:30:00.000Z",
      createdAtLabel: "12 dic 2026",
      confirmedAt: "2026-12-12T18:30:00.000Z",
      waitingMinutes: 5,
      fulfillment: "pending",
      customerWhatsapp: null,
      customerName: "Ana",
      accessToken: null,
      origin: "menu",
      paymentConfirmed: false,
      manualPaymentReview: false,
      paymentMethod: "cash",
      totalCents: 1000,
      paidCents: 0,
      deliveryMethod: "pickup",
      deliveryAddress: null,
      payments: [],
    };
    const getItem = vi
      .spyOn(Storage.prototype, "getItem")
      .mockImplementation(() => {
        throw new Error("storage unavailable");
      });
    const setItem = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("storage unavailable");
      });
    let rejectPayment!: (error: Error) => void;
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementationOnce(
      () =>
        new Promise((_resolve, reject) => {
          rejectPayment = reject;
        }),
    );
    render(
      <KitchenBoard
        kind="menu"
        cards={[card]}
        initialTab="pending"
        appUrl="https://example.test"
      />,
    );
    fireEvent.click(
      screen.getAllByRole("button", { name: "Ver detalle de CV-PAGO" })[0],
    );
    let dialog = screen.getByRole("dialog", { name: "Detalle de comanda" });
    fireEvent.change(within(dialog).getByLabelText("Importe recibido"), {
      target: { value: "5" },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Registrar pago" }),
    );
    expect(
      within(dialog).getByRole("button", { name: "Cerrar detalle" }),
    ).toBeDisabled();
    expect(
      within(dialog).getByRole("button", { name: "Cancelar pedido" }),
    ).toBeDisabled();
    expect(
      within(dialog).getByRole("button", { name: "Actualizando…" }),
    ).toBeDisabled();
    vi.spyOn(dialog, "getBoundingClientRect").mockReturnValue({
      left: 20,
      right: 300,
      top: 20,
      bottom: 700,
      x: 20,
      y: 20,
      width: 280,
      height: 680,
      toJSON: () => ({}),
    });
    fireEvent.pointerDown(dialog, { clientX: 5, clientY: 5 });
    fireEvent.click(dialog, { clientX: 5, clientY: 5 });
    expect(
      screen.getByRole("dialog", { name: "Detalle de comanda" }),
    ).toBeInTheDocument();
    rejectPayment(new Error("offline"));
    expect(
      await within(dialog).findByText(/No se pudo verificar el pago/),
    ).toBeInTheDocument();
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Cerrar detalle" }),
    );
    fireEvent.click(
      screen.getAllByRole("button", { name: "Ver detalle de CV-PAGO" })[0],
    );
    dialog = screen.getByRole("dialog", { name: "Detalle de comanda" });
    fireEvent.change(within(dialog).getByLabelText("Importe recibido"), {
      target: { value: "6" },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Registrar pago" }),
    );
    expect(
      within(dialog).getByText(/Hay un intento pendiente/),
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    fetchMock.mockRestore();
    getItem.mockRestore();
    setItem.mockRestore();
  });
  it("muestra el fallo de red en la tarjeta y permite reintentar", async () => {
    const card: KitchenCard = {
      id: "network-order",
      reference: "RED-1",
      branchName: "Centro",
      lines: [{ name: "Café", quantity: 1 }],
      createdAt: "2026-12-12T18:30:00.000Z",
      createdAtLabel: "12 dic 2026",
      confirmedAt: "2026-12-12T18:30:00.000Z",
      waitingMinutes: 5,
      fulfillment: "confirmed",
      customerWhatsapp: null,
      customerName: "Ana",
      accessToken: null,
      origin: "menu",
      paymentConfirmed: true,
      manualPaymentReview: false,
      paymentMethod: "codi",
      totalCents: 1000,
      paidCents: 0,
      deliveryMethod: "pickup",
      deliveryAddress: null,
      payments: [],
    };
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockRejectedValueOnce(new Error("offline"));
    render(
      <KitchenBoard kind="menu" cards={[card]} appUrl="https://example.test" />,
    );
    const ticket = screen
      .getAllByRole("article")
      .find((element) => within(element).queryByText("RED-1"))!;
    fireEvent.click(within(ticket).getByRole("button", { name: "Empezar" }));
    expect(await within(ticket).findByRole("alert")).toHaveTextContent(
      "No hay conexión",
    );
    await waitFor(() =>
      expect(
        within(ticket).getByRole("button", { name: "Empezar" }),
      ).toBeEnabled(),
    );
    fetchMock.mockRestore();
  });
  it("bloquea el reenvío hasta que llegan los datos actualizados", async () => {
    const card: KitchenCard = {
      id: "order-refresh",
      reference: "REF-1",
      branchName: "Centro",
      lines: [],
      createdAt: "2026-12-12T18:30:00.000Z",
      createdAtLabel: "12 dic 2026",
      confirmedAt: "2026-12-12T18:30:00.000Z",
      waitingMinutes: 5,
      fulfillment: "confirmed",
      customerWhatsapp: null,
      customerName: "Ana",
      accessToken: null,
      origin: "menu",
      paymentConfirmed: true,
      manualPaymentReview: false,
      paymentMethod: "codi",
      totalCents: 1000,
      paidCents: 0,
      deliveryMethod: "pickup",
      deliveryAddress: null,
      payments: [],
    };
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue({ ok: true } as Response);
    const view = render(
      <KitchenBoard kind="menu" cards={[card]} appUrl="https://example.test" />,
    );
    const ticket = screen.getAllByRole("article")[0];
    const start = within(ticket).getByRole("button", { name: "Empezar" });
    start.focus();
    fireEvent.click(start);
    await waitFor(() =>
      expect(
        within(ticket).getAllByRole("button", { name: "Actualizando…" })[0],
      ).toBeDisabled(),
    );
    fireEvent.click(
      within(ticket).getAllByRole("button", { name: "Actualizando…" })[0],
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const refreshCount = refresh.mock.calls.length;
    fireEvent.click(
      within(ticket).getByRole("button", { name: "Volver a consultar" }),
    );
    expect(refresh).toHaveBeenCalledTimes(refreshCount + 1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const outside = screen.getByRole("button", { name: /Por confirmar/ });
    outside.focus();
    view.rerender(
      <KitchenBoard
        kind="menu"
        cards={[{ ...card, fulfillment: "preparing" }]}
        appUrl="https://example.test"
      />,
    );
    expect(outside).toHaveFocus();
    fireEvent.click(screen.getByRole("button", { name: /En preparación/ }));
    expect(screen.getAllByRole("button", { name: "Listo" })[0]).toBeEnabled();
    fetchMock.mockRestore();
  });
});
