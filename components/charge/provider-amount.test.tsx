import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ChargeView } from "@/components/charge/charge-view";
import { requestedProviderCents } from "@/components/charge/provider-amount";
import type { ChargeDto } from "@/modules/charges/types";

describe("requestedProviderCents", () => {
  it("en el piloto real pide un centavo y en el simulador el importe comercial", () => {
    expect(requestedProviderCents(15_000, { pilotFixedCent: true })).toBe(1);
    expect(requestedProviderCents(15_000, { pilotFixedCent: false })).toBe(
      15_000,
    );
    expect(
      requestedProviderCents(15_000, {
        pilotFixedCent: true,
        simulatedQr: true,
      }),
    ).toBe(15_000);
    expect(
      requestedProviderCents(15_000, {
        pilotFixedCent: true,
        openAmount: true,
      }),
    ).toBeNull();
  });
});

const paid: ChargeDto = {
  id: "3f2b8c1e-0000-4000-8000-000000000001",
  reference: "CV-3F2B8C1E",
  amountCents: 15_000,
  receivedCents: 1,
  currency: "MXN",
  status: "paid",
  collectionMethod: "qr",
  phoneLast4: null,
  createdAt: "2026-12-15T12:00:00.000Z",
  expiresAt: null,
  closedAt: null,
  qr: null,
};

describe("ChargeView pago confirmado", () => {
  it("atribuye al banco el importe recibido, no el comercial", () => {
    render(
      <ChargeView
        charge={paid}
        remainingMs={null}
        connection="ok"
        refreshing={false}
        closeError={null}
        onRefresh={() => {}}
        onRequestClose={() => {}}
        pilotFixedCent
      />,
    );

    expect(screen.getByText("Pago confirmado")).toBeInTheDocument();
    expect(screen.getByText("Importe recibido")).toBeInTheDocument();
    expect(
      screen.getByText("Importe recibido").nextElementSibling,
    ).toHaveTextContent("$0.01");
    expect(
      screen.queryByText(/confirmó el pago de \$150\.00/),
    ).not.toBeInTheDocument();
    expect(screen.getByText("Importe comercial")).toBeInTheDocument();
    expect(screen.getByText("$150.00")).toBeInTheDocument();
  });
});
