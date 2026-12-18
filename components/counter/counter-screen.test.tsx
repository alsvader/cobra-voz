import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import toast from "react-hot-toast";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  announceVerifiedPayment,
  isPaymentSpeechPrimed,
  primePaymentSpeech,
} from "@/adapters/speech/announce";
import type { CounterPaymentDto } from "@/modules/counter/types";
import { CounterScreen } from "./counter-screen";

const payload = "COBRAVOZ-MOCK|counter|merchant|0";

function payment(id: string, amountCents: number): CounterPaymentDto {
  return {
    id,
    amountCents,
    reference: `CV-${id.slice(0, 8).toUpperCase()}`,
    occurredAt: "2026-11-23T07:00:00.000Z",
    occurredLabel: "23 nov, 01:00",
  };
}

vi.mock("@/adapters/speech/announce", () => ({
  announceVerifiedPayment: vi.fn(),
  isPaymentSpeechPrimed: vi.fn(() => false),
  primePaymentSpeech: vi.fn(),
  subscribePaymentSpeechPrimed: vi.fn(() => () => undefined),
}));

function screenOf(
  allowTestPayment: boolean,
  initialPayments: CounterPaymentDto[] = [],
  extra: { initialUpdateFailed?: boolean } = {},
) {
  return render(
    <CounterScreen
      merchantName="Minino Coffee"
      branchId="branch-test"
      payload={payload}
      simulated
      initialPayments={initialPayments}
      allowTestPayment={allowTestPayment}
      {...extra}
    />,
  );
}

function poll() {
  act(() => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
}

beforeEach(() => {
  // react-hot-toast llama a matchMedia al montar el Toaster.
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    dispatchEvent: () => false,
  }));
  vi.mocked(isPaymentSpeechPrimed).mockReturnValue(false);
  sessionStorage.clear();
});

afterEach(() => {
  toast.removeAll();
  sessionStorage.clear();
  vi.unstubAllGlobals();
});

describe("CounterScreen", () => {
  it("deshabilita la activación de sonido después del toque", async () => {
    const user = userEvent.setup();
    screenOf(false);

    const activate = screen.getByRole("button", { name: "Activar sonido" });
    expect(activate).toBeEnabled();
    await user.click(activate);

    expect(
      screen.getByRole("button", { name: "Sonido activado" }),
    ).toBeDisabled();
    expect(primePaymentSpeech).toHaveBeenCalledTimes(1);
  });

  it("inicia Sonido activado y anuncia si el audio ya estaba desbloqueado al entrar", async () => {
    vi.mocked(isPaymentSpeechPrimed).mockReturnValue(true);
    const sale = payment("00000000-0000-4000-8000-000000000010", 1200);
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ payments: [sale] })),
    );
    screenOf(false);

    expect(
      screen.getByRole("button", { name: "Sonido activado" }),
    ).toBeDisabled();
    poll();
    await waitFor(() =>
      expect(announceVerifiedPayment).toHaveBeenCalledWith(sale, {
        queueSpeech: true,
      }),
    );
    expect(primePaymentSpeech).not.toHaveBeenCalled();
  });

  it("recuerda Sonido activado al volver a entrar en la misma pestaña", async () => {
    const user = userEvent.setup();
    const first = screenOf(false);
    await user.click(screen.getByRole("button", { name: "Activar sonido" }));
    expect(
      screen.getByRole("button", { name: "Sonido activado" }),
    ).toBeDisabled();
    first.unmount();

    screenOf(false);
    expect(
      screen.getByRole("button", { name: "Sonido activado" }),
    ).toBeDisabled();
  });

  it("oculta el pago de prueba fuera de local", () => {
    screenOf(false);
    expect(
      screen.queryByRole("button", { name: /simular un pago/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Ver todas las ventas" }),
    ).not.toBeInTheDocument();
  });

  it("coloca el pago de prueba antes de Pagos recientes", () => {
    screenOf(true);
    const simulate = screen.getByRole("button", {
      name: "Simular un pago de $10.00",
    });
    const heading = screen.getByRole("heading", { name: "Pagos recientes" });
    expect(
      simulate.compareDocumentPosition(heading) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("muestra QR abierto, pasos, impresión y estado vacío sin inventar pagos", () => {
    screenOf(false);
    expect(screen.getByTestId("codi-qr")).toBeInTheDocument();
    expect(
      screen.getByText("QR de prueba · no sirve para pagar"),
    ).toBeInTheDocument();
    expect(screen.getAllByText("Aún no hay pagos")).toHaveLength(2);
    expect(screen.queryByText("Pago confirmado")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Imprimir QR" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Activar sonido" }),
    ).toBeEnabled();
  });

  it("al simular un pago lo muestra y pide el aviso de voz", async () => {
    const user = userEvent.setup();
    const sale = payment("00000000-0000-4000-8000-000000000010", 1000);
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (
          url === "/api/counter-qr/test-payment?branchId=branch-test" &&
          init?.method === "POST"
        ) {
          return Response.json({ payment: sale }, { status: 201 });
        }
        return Response.json({ payments: [sale] });
      }),
    );
    screenOf(true);

    await user.click(
      screen.getByRole("button", { name: "Simular un pago de $10.00" }),
    );

    expect(primePaymentSpeech).toHaveBeenCalledTimes(1);
    expect(
      await screen.findByRole("button", { name: "Cerrar aviso" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Sonido activado" }),
    ).toBeDisabled();
    expect(screen.getAllByText("Pago confirmado").length).toBeGreaterThan(1);
    expect(screen.getByRole("link", { name: /\$10\.00/ })).toHaveTextContent(
      "QR de mostrador",
    );
    expect(screen.getAllByText("$10.00")).toHaveLength(3);
    expect(announceVerifiedPayment).toHaveBeenCalledWith(sale, {
      queueSpeech: true,
    });

    await user.click(screen.getByRole("button", { name: "Cerrar aviso" }));
    await waitFor(
      () => {
        expect(
          screen.queryByRole("button", { name: "Cerrar aviso" }),
        ).not.toBeInTheDocument();
      },
      { timeout: 3000 },
    );
    const row = screen.getByRole("link", { name: /\$10\.00/ });
    expect(row).toHaveAttribute("href", `/ventas/${sale.id}?desde=mostrador`);
    expect(row).toHaveTextContent("Confirmado");
    expect(row).toHaveTextContent("QR de mostrador");
    expect(row).toHaveTextContent("23 nov, 01:00");
    expect(row).toHaveTextContent(sale.reference);
    expect(
      screen.getByRole("link", { name: "Ver todas las ventas" }),
    ).toHaveAttribute("href", "/ventas");
  });

  it("con sonido activado, simular un pago pide el aviso de voz", async () => {
    const user = userEvent.setup();
    const sale = payment("00000000-0000-4000-8000-000000000010", 1000);
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (
          url === "/api/counter-qr/test-payment?branchId=branch-test" &&
          init?.method === "POST"
        ) {
          return Response.json({ payment: sale }, { status: 201 });
        }
        return Response.json({ payments: [sale] });
      }),
    );
    screenOf(true);

    await user.click(screen.getByRole("button", { name: "Activar sonido" }));
    expect(
      screen.getByRole("button", { name: "Sonido activado" }),
    ).toBeDisabled();
    await user.click(
      screen.getByRole("button", { name: "Simular un pago de $10.00" }),
    );

    await waitFor(() =>
      expect(announceVerifiedPayment).toHaveBeenCalledWith(sale, {
        queueSpeech: true,
      }),
    );
    expect(primePaymentSpeech).toHaveBeenCalledTimes(2);
    expect(
      screen.getByRole("button", { name: "Sonido activado" }),
    ).toBeDisabled();
  });

  it("no anuncia mientras el sonido está bloqueado y sí tras activarlo", async () => {
    const first = payment("00000000-0000-4000-8000-000000000010", 1000);
    const second = payment("00000000-0000-4000-8000-000000000011", 1000);
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ payments: [first] }))
      .mockResolvedValue(Response.json({ payments: [second, first] }));
    vi.stubGlobal("fetch", fetchMock);
    screenOf(false);

    poll();
    expect(await screen.findByRole("link", { name: /10\.00/ })).toBeVisible();
    expect(
      await screen.findByRole(
        "button",
        { name: "Cerrar aviso" },
        { timeout: 3000 },
      ),
    ).toBeInTheDocument();
    expect(announceVerifiedPayment).not.toHaveBeenCalled();

    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Activar sonido" }));
    poll();

    await waitFor(() =>
      expect(announceVerifiedPayment).toHaveBeenCalledTimes(1),
    );
    expect(announceVerifiedPayment).toHaveBeenCalledWith(second, {
      queueSpeech: true,
    });
  });

  it("anuncia dos pagos iguales en orden y no los repite si vuelven a aparecer", async () => {
    const user = userEvent.setup();
    const first = payment("00000000-0000-4000-8000-000000000010", 1000);
    const second = payment("00000000-0000-4000-8000-000000000011", 1000);
    const fetchMock = vi.fn(async () =>
      Response.json({ payments: [second, first] }),
    );
    vi.stubGlobal("fetch", fetchMock);
    screenOf(true);
    await user.click(screen.getByRole("button", { name: "Activar sonido" }));

    const simulate = screen.getByRole("button", { name: /simular un pago/i });
    await user.click(simulate);
    await waitFor(() =>
      expect(announceVerifiedPayment).toHaveBeenCalledTimes(2),
    );
    await user.click(simulate);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(4));

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/counter-qr/payments?branchId=branch-test",
      { cache: "no-store" },
    );
    expect(announceVerifiedPayment).toHaveBeenNthCalledWith(1, first, {
      queueSpeech: true,
    });
    expect(announceVerifiedPayment).toHaveBeenNthCalledWith(2, second, {
      queueSpeech: true,
    });
    expect(announceVerifiedPayment).toHaveBeenCalledTimes(2);
    const rows = screen.getAllByRole("link", { name: /10\.00/ });
    expect(rows).toHaveLength(2);
    expect(rows.map((row) => row.getAttribute("href"))).toEqual([
      `/ventas/${second.id}?desde=mostrador`,
      `/ventas/${first.id}?desde=mostrador`,
    ]);
  });

  it("no avisa los pagos que ya estaban al abrir", () => {
    render(
      <CounterScreen
        merchantName="Minino Coffee"
        branchId="branch-test"
        payload={payload}
        simulated
        initialPayments={[
          payment("00000000-0000-4000-8000-000000000011", 2500),
        ]}
      />,
    );

    const row = screen.getByRole("link", { name: /\$25\.00/ });
    expect(row).toHaveTextContent("Confirmado");
    expect(row).toHaveTextContent("QR de mostrador");
    expect(row.querySelector("svg.lucide-store")).not.toBeNull();
    expect(row.querySelector("svg.lucide-circle-check")).not.toBeNull();
    expect(
      screen.queryByRole("button", { name: "Cerrar aviso" }),
    ).not.toBeInTheDocument();
    expect(announceVerifiedPayment).not.toHaveBeenCalled();
    expect(
      screen.getByRole("link", { name: "Ver todas las ventas" }),
    ).toHaveAttribute("href", "/ventas");
  });

  it("muestra cinco pagos y el enlace al historial completo", () => {
    const rows = Array.from({ length: 6 }, (_, index) =>
      payment(`00000000-0000-4000-8000-00000000000${index}`, (index + 1) * 100),
    );
    render(
      <CounterScreen
        merchantName="Minino Coffee"
        branchId="branch-test"
        payload={payload}
        simulated
        initialPayments={rows}
      />,
    );

    expect(screen.getAllByRole("link", { name: /\$/ })).toHaveLength(5);
    expect(screen.getByRole("link", { name: /\$1\.00/ })).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /\$6\.00/ }),
    ).not.toBeInTheDocument();
    const salesLink = screen.getByRole("link", {
      name: "Ver todas las ventas",
    });
    const firstRow = screen.getByRole("link", { name: /\$1\.00/ });
    expect(salesLink).toHaveAttribute("href", "/ventas");
    expect(salesLink).toHaveTextContent("Ver todas");
    expect(
      salesLink.compareDocumentPosition(firstRow) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("conserva el último pago confirmado si falla la actualización", async () => {
    const known = payment("00000000-0000-4000-8000-000000000010", 1500);
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue(Response.json({ payments: [known] }));
    vi.stubGlobal("fetch", fetchMock);
    screenOf(false, [known]);

    poll();
    expect(
      await screen.findByText("No se pudo actualizar"),
    ).toBeInTheDocument();
    expect(screen.getAllByText("$15.00").length).toBeGreaterThan(0);
    expect(screen.getAllByText("23 nov, 01:00").length).toBeGreaterThan(0);
    expect(screen.queryByText("Aún no hay pagos")).not.toBeInTheDocument();

    poll();
    await waitFor(() =>
      expect(
        screen.queryByText("No se pudo actualizar"),
      ).not.toBeInTheDocument(),
    );
    expect(screen.getAllByText("$15.00").length).toBeGreaterThan(0);
  });

  it("no afirma que no hay pagos si la primera lectura falló", () => {
    screenOf(false, [], { initialUpdateFailed: true });
    expect(screen.getAllByText("No se pudo actualizar").length).toBeGreaterThan(
      0,
    );
    expect(
      screen.getByText(/No sabemos si hay pagos nuevos/),
    ).toBeInTheDocument();
    expect(screen.queryByText("Aún no hay pagos")).not.toBeInTheDocument();
    expect(screen.getByTestId("codi-qr")).toBeInTheDocument();
  });

  it("oculta QR y pagos si la sucursal activa cambió", async () => {
    const known = payment("00000000-0000-4000-8000-000000000010", 1500);
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({ error: "counter_branch_changed" }, { status: 409 }),
      ),
    );
    screenOf(false, [known]);

    poll();
    expect(
      await screen.findByText("La sucursal activa cambió"),
    ).toBeInTheDocument();
    expect(screen.queryByTestId("codi-qr")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /\$15\.00/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Abrir de nuevo" }),
    ).toHaveAttribute("href", "/mostrador");
  });
});
