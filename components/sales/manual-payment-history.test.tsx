import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ManualPaymentHistory } from "@/components/sales/manual-payment-history";

const payments = [
  {
    id: "11111111-0000-4000-8000-000000000001",
    orderId: "aaaaaaaa-0000-4000-8000-00000000000a",
    method: "transfer",
    amountCents: 54_000,
    createdAt: new Date("2026-12-01T18:00:00.000Z"),
  },
  {
    id: "22222222-0000-4000-8000-000000000002",
    orderId: "bbbbbbbb-0000-4000-8000-00000000000b",
    method: "cash",
    amountCents: 1_500,
    createdAt: new Date("2026-11-20T18:00:00.000Z"),
  },
];

function renderHistory(overrides: Partial<Parameters<typeof ManualPaymentHistory>[0]> = {}) {
  return render(
    <ManualPaymentHistory
      payments={payments}
      page={1}
      pageSize={50}
      total={2}
      hasNext={false}
      timeZone="America/Mexico_City"
      pageHref={(target) => `/ventas?abonosPagina=${target}`}
      {...overrides}
    />,
  );
}

describe("ManualPaymentHistory", () => {
  it("lista cada abono con su referencia, método e importe", () => {
    renderHistory();

    expect(screen.getByText("CV-AAAAAAAA")).toBeInTheDocument();
    expect(screen.getByText("CV-BBBBBBBB")).toBeInTheDocument();
    expect(screen.getByText("$540.00")).toBeInTheDocument();
    expect(screen.getByText("$15.00")).toBeInTheDocument();
    expect(screen.getByText(/Transferencia/)).toBeInTheDocument();
    expect(screen.getByText(/Efectivo/)).toBeInTheDocument();
  });

  it("con una sola página no dibuja la navegación", () => {
    renderHistory();

    expect(
      screen.queryByRole("navigation", { name: "Páginas de abonos" }),
    ).not.toBeInTheDocument();
  });

  it("en la segunda página enlaza a la anterior y a la siguiente", () => {
    renderHistory({ page: 2, total: 151, hasNext: true });

    expect(
      screen.getByRole("link", { name: "Abonos más recientes" }),
    ).toHaveAttribute("href", "/ventas?abonosPagina=1");
    expect(
      screen.getByRole("link", { name: "Abonos más antiguos" }),
    ).toHaveAttribute("href", "/ventas?abonosPagina=3");
    expect(screen.getByText("Página 2 de 4")).toBeInTheDocument();
  });

  it("en la última página desactiva el avance sin esconder el retroceso", () => {
    renderHistory({ page: 4, total: 151, hasNext: false });

    expect(
      screen.queryByRole("link", { name: "Abonos más antiguos" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Abonos más recientes" }),
    ).toHaveAttribute("href", "/ventas?abonosPagina=3");
  });

  it("una página sin abonos ofrece volver a los más recientes", () => {
    renderHistory({ payments: [], page: 9, total: 151, hasNext: false });

    expect(screen.getByText("No hay abonos en esta página")).toBeInTheDocument();
    const links = screen.getAllByRole("link", { name: "Abonos más recientes" });
    expect(links).toHaveLength(2);
    expect(links[0]).toHaveAttribute("href", "/ventas?abonosPagina=1");
  });
});
