import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AppBar, AppRail, AppSidebar } from "@/components/shell/app-nav";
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
    expect(screen.getByRole("button", { name: "Cobrar" })).not.toHaveAttribute(
      "href",
    );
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

describe("navegación durante un cobro", () => {
  it("marca Cobrar como activo en el rail y Cobro manual en el sidebar", () => {
    render(
      <>
        <AppRail current="cobro" />
        <AppSidebar current="cobro" />
      </>,
    );
    const marked = screen.getAllByRole("link", { current: "page" });
    expect(marked.map((item) => item.textContent)).toEqual(["Cobro manual"]);
    expect(
      screen
        .getAllByRole("button", { name: "Cobrar" })
        .every((button) => button.getAttribute("aria-current") === "page"),
    ).toBe(true);
  });

  it("en Mostrador marca Cobrar en barra/rail y Mostrador en el sidebar, nunca Inicio", () => {
    render(
      <>
        <AppBar current="mostrador" />
        <AppRail current="mostrador" />
        <AppSidebar current="mostrador" />
      </>,
    );
    expect(
      screen
        .getAllByRole("link", { name: "Inicio" })
        .every((link) => link.getAttribute("aria-current") === null),
    ).toBe(true);
    expect(
      screen
        .getAllByRole("button", { name: "Cobrar" })
        .every((button) => button.getAttribute("aria-current") === "page"),
    ).toBe(true);
    const marked = screen.getAllByRole("link", { current: "page" });
    expect(marked.map((item) => item.textContent)).toEqual(["Mostrador"]);
  });

  it.each([
    ["negocios", "Negocios"],
    ["sucursales", "Sucursales"],
    ["configuracion", "Configuración"],
  ] as const)(
    "en %s marca Más en barra/rail y %s en el sidebar, nunca Inicio",
    (current, label) => {
      render(
        <>
          <AppBar current={current} />
          <AppRail current={current} />
          <AppSidebar current={current} />
        </>,
      );
      expect(
        screen
          .getAllByRole("link", { name: "Inicio" })
          .every((link) => link.getAttribute("aria-current") === null),
      ).toBe(true);
      expect(
        screen
          .getAllByRole("button", { name: "Más" })
          .every((button) => button.getAttribute("aria-current") === "page"),
      ).toBe(true);
      const marked = screen.getAllByRole("link", { current: "page" });
      expect(marked.map((item) => item.textContent)).toEqual([label]);
    },
  );
});
