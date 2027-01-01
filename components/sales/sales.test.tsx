import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DailySummary } from "@/components/sales/daily-summary";
import { MovementHistory } from "@/components/sales/movement-history";
import { MovementPeriodFilter } from "@/components/sales/movement-period-filter";
import { MovementStatusFilter } from "@/components/sales/movement-status-filter";
import { TransactionRow } from "@/components/sales/transaction-row";
import type { MovementDto } from "@/modules/sales/types";

const pending: MovementDto = {
  id: "3f2b8c1e-0000-4000-8000-000000000001",
  reference: "CV-3F2B8C1E",
  status: "waiting_payment",
  amountCents: 15050,
  occurredAt: "2026-11-15T18:00:00.000Z",
  occurredLabel: "15 nov, 12:00",
};

describe("DailySummary", () => {
  it("muestra el total del día y el número de pagos confirmados", () => {
    render(<DailySummary variant="full" totalCents={30050} count={2} />);

    expect(screen.getByText("Recibido hoy")).toBeInTheDocument();
    expect(screen.getByText("$300.50")).toBeInTheDocument();
    expect(screen.getByText("2 pagos confirmados")).toBeInTheDocument();
  });

  it("un día sin pagos conciliados dice $0.00 y cero pagos", () => {
    render(<DailySummary variant="compact" totalCents={0} count={0} />);

    expect(screen.getByText("$0.00")).toBeInTheDocument();
    expect(screen.getByText("0 pagos confirmados")).toBeInTheDocument();
  });
});

describe("TransactionRow", () => {
  it("en Inicio muestra el recibido real de mostrador o ausencia", () => {
    const view = render(
      <ul>
        <TransactionRow
          from="inicio"
          layout="card"
          movement={{
            ...pending,
            methodLabel: "QR de mostrador",
            receivedCents: 1,
          }}
        />
      </ul>,
    );
    expect(screen.getByText("$0.01")).toBeInTheDocument();
    view.rerender(
      <ul>
        <TransactionRow
          from="inicio"
          layout="card"
          movement={{ ...pending, methodLabel: "QR de mostrador" }}
        />
      </ul>,
    );
    expect(screen.getByText("—")).toBeInTheDocument();
    expect(screen.queryByText("$150.50")).not.toBeInTheDocument();
  });
  it("distingue importe conciliado del comercial y conserva canal y origen", () => {
    render(
      <ul>
        <TransactionRow
          from="ventas"
          movement={{
            ...pending,
            status: "paid",
            receivedCents: 1,
            channelLabel: "QR",
            originLabel: "Caja",
          }}
        />
      </ul>,
    );
    expect(screen.getByText("Recibido")).toBeInTheDocument();
    expect(screen.getByText("$0.01")).toBeInTheDocument();
    expect(screen.getByText("QR")).toBeInTheDocument();
    expect(screen.getByText("Caja")).toBeInTheDocument();
  });

  it("no presenta un importe de mostrador sin evidencia", () => {
    render(
      <ul>
        <TransactionRow
          from="ventas"
          movement={{ ...pending, methodLabel: "QR de mostrador" }}
        />
      </ul>,
    );
    expect(screen.getByText("Importe no disponible")).toBeInTheDocument();
    expect(screen.queryByText("$150.50")).not.toBeInTheDocument();
  });
  it("un pendiente no usa el check de pagado y abre el detalle", () => {
    render(
      <ul>
        <TransactionRow movement={pending} from="ventas" />
      </ul>,
    );

    expect(screen.getByText("Esperando pago")).toBeInTheDocument();
    expect(screen.queryByText("Pagado")).not.toBeInTheDocument();
    expect(screen.getByRole("link")).toHaveAttribute(
      "href",
      `/ventas/${pending.id}?desde=ventas`,
    );
  });

  it("desde Inicio, un cobro vigente abre el estatus y uno pagado el detalle", () => {
    const waiting = render(
      <ul>
        <TransactionRow movement={pending} from="inicio" />
      </ul>,
    );
    expect(screen.getByRole("link")).toHaveAttribute(
      "href",
      `/cobro/${pending.id}`,
    );
    waiting.unmount();

    const creating = render(
      <ul>
        <TransactionRow
          movement={{ ...pending, status: "created" }}
          from="inicio"
        />
      </ul>,
    );
    expect(screen.getByRole("link")).toHaveAttribute(
      "href",
      `/cobro/${pending.id}`,
    );
    creating.unmount();

    render(
      <ul>
        <TransactionRow
          movement={{ ...pending, status: "paid" }}
          from="inicio"
        />
      </ul>,
    );
    expect(screen.getByRole("link")).toHaveAttribute(
      "href",
      `/ventas/${pending.id}?desde=inicio`,
    );
  });
});

describe("MovementStatusFilter", () => {
  it("marca el estado elegido y Todos no lleva parámetro", () => {
    render(<MovementStatusFilter status="qr_uncertain" />);

    expect(screen.getByRole("link", { name: "Sin confirmar" })).toHaveAttribute(
      "href",
      "/ventas?estado=qr_uncertain",
    );
    expect(screen.getByRole("link", { name: "Sin confirmar" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Todos" })).toHaveAttribute(
      "href",
      "/ventas",
    );
    expect(screen.getByRole("link", { name: "Todos" })).not.toHaveAttribute(
      "aria-current",
    );
    expect(screen.getByRole("link", { name: "Pagado" })).toHaveAttribute(
      "href",
      "/ventas?estado=paid",
    );
  });

  it("conserva el mes anterior al cambiar de estado", () => {
    render(<MovementStatusFilter status="paid" period="mes" cut="anterior" />);

    expect(screen.getByRole("link", { name: "Todos" })).toHaveAttribute(
      "href",
      "/ventas?periodo=mes&corte=anterior",
    );
    expect(screen.getByRole("link", { name: "Pagado" })).toHaveAttribute(
      "href",
      "/ventas?estado=paid&periodo=mes&corte=anterior",
    );
  });
});

describe("MovementPeriodFilter", () => {
  it("muestra los cortes solo en Mes y volver a Hoy no arrastra el corte", () => {
    render(
      <MovementPeriodFilter
        status="paid"
        period="mes"
        cut="anterior"
        timeZone="America/Mexico_City"
        now={new Date("2026-11-15T18:00:00.000Z")}
      />,
    );

    expect(screen.getByRole("link", { name: "Hoy" })).toHaveAttribute(
      "href",
      "/ventas?estado=paid&periodo=hoy",
    );
    expect(
      screen.getByRole("link", { name: "Anterior · octubre" }),
    ).toHaveAttribute("aria-current", "page");
    expect(
      screen.getByRole("link", { name: "Previo · septiembre" }),
    ).toHaveAttribute("href", "/ventas?estado=paid&periodo=mes&corte=previo");
  });
});

describe("MovementHistory", () => {
  it("un filtro vacío no dice que no hay movimientos", () => {
    render(
      <MovementHistory
        variant="history"
        from="ventas"
        status="expired"
        initial={[]}
      />,
    );

    expect(
      screen.getByText("No hay cobros en este estado"),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Aún no tienes movimientos"),
    ).not.toBeInTheDocument();
  });

  it("un periodo vacío no dice que el comercio no tiene movimientos", () => {
    render(
      <MovementHistory
        variant="history"
        from="ventas"
        period="hoy"
        initial={[]}
      />,
    );

    expect(
      screen.getByText("No hay movimientos en este periodo"),
    ).toBeInTheDocument();
  });

  it("la página siguiente conserva estado y periodo, y se oculta si cabe en una", () => {
    const { rerender } = render(
      <MovementHistory
        variant="history"
        from="ventas"
        status="paid"
        period="mes"
        cut="anterior"
        initial={[pending]}
        page={1}
        pageSize={10}
        total={11}
      />,
    );

    expect(screen.getByText("Página 1 de 2")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Siguiente" })).toHaveAttribute(
      "href",
      "/ventas?estado=paid&periodo=mes&corte=anterior&pagina=2",
    );
    expect(
      screen.queryByRole("link", { name: "Anterior" }),
    ).not.toBeInTheDocument();

    rerender(
      <MovementHistory
        variant="history"
        from="ventas"
        status="paid"
        initial={[pending]}
        page={1}
        pageSize={10}
        total={1}
      />,
    );

    expect(screen.queryByText(/Página/)).not.toBeInTheDocument();
  });
});
