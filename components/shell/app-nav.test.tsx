import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AppBar } from "@/components/shell/app-nav";
import { ReceivedToday } from "@/components/home/received-today";

describe("AppBar", () => {
  it("ofrece Inicio, Caja y Ventas, y Cobrar no navega solo", () => {
    render(<AppBar current="inicio" />);

    expect(screen.getByRole("link", { name: "Inicio" })).toHaveAttribute(
      "href",
      "/inicio",
    );
    expect(screen.getByRole("link", { name: "Inicio" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Caja" })).toHaveAttribute(
      "href",
      "/caja",
    );
    expect(screen.getByRole("link", { name: "Ventas" })).toHaveAttribute(
      "href",
      "/ventas",
    );
    expect(
      screen.getByRole("button", { name: "Cobrar" }),
    ).not.toHaveAttribute("href");
  });
});

describe("ReceivedToday", () => {
  it("nombra el agregado como dinero recibido y conserva el cero real", () => {
    render(<ReceivedToday totalCents={0} count={0} />);

    expect(
      screen.getByRole("region", { name: "Cobros recibidos hoy" }),
    ).toBeInTheDocument();
    expect(screen.getByText("$0.00")).toBeInTheDocument();
    expect(screen.getByText("0 pagos confirmados")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver ventas" })).toHaveAttribute(
      "href",
      "/ventas",
    );
  });
});
