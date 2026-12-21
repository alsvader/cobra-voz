import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AdminContextHeader } from "@/components/merchant/admin-context-header";

const context = {
  merchantName: "Comercio de prueba",
  branchName: "Principal",
  desde: "/configuracion",
};

describe("AdminContextHeader", () => {
  it("muestra logo y contexto sin flecha si no se pide", () => {
    render(<AdminContextHeader {...context} />);

    expect(screen.getByRole("img", { name: "CobraVoz" })).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Comercio de prueba/ }),
    ).toHaveAttribute("href", "/negocios?desde=%2Fconfiguracion");
    expect(screen.getByRole("link", { name: /Principal/ })).toHaveAttribute(
      "href",
      "/sucursales?desde=%2Fconfiguracion",
    );
    expect(
      screen.queryByRole("link", { name: "Volver a Inicio" }),
    ).not.toBeInTheDocument();
  });

  it("coloca la flecha de regresar junto al logo cuando se indica", () => {
    render(
      <AdminContextHeader
        {...context}
        backHref="/inicio"
        backLabel="Volver a Inicio"
      />,
    );

    expect(
      screen.getByRole("link", { name: "Volver a Inicio" }),
    ).toHaveAttribute("href", "/inicio");
  });
});
