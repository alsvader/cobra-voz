import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { OlderUnconfirmedChargesLink } from "@/components/charge/older-unconfirmed-charges-link";

describe("OlderUnconfirmedChargesLink", () => {
  it("abre Ventas filtrada a sin confirmar", () => {
    render(<OlderUnconfirmedChargesLink />);

    expect(
      screen.getByRole("link", { name: "Ver cobros sin confirmar anteriores" }),
    ).toHaveAttribute("href", "/ventas?estado=qr_uncertain");
  });

  it("incluye todas las sucursales si el aviso abarca el negocio", () => {
    render(<OlderUnconfirmedChargesLink allBranches />);

    expect(
      screen.getByRole("link", { name: "Ver cobros sin confirmar anteriores" }),
    ).toHaveAttribute("href", "/ventas?estado=qr_uncertain&alcance=negocio");
  });
});
