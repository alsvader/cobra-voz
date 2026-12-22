import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { BranchDetail } from "./branch-detail";

describe("detalle por sucursal", () => {
  it("muestra la oferta e inventario de la sucursal elegida y conserva el borrador", async () => {
    const user = userEvent.setup();
    render(
      <BranchDetail
        initialBranchId="a"
        branches={[
          {
            id: "a",
            name: "Centro",
            offer: (
              <label>
                Precio Centro
                <input />
              </label>
            ),
            inventory: <p>Existencias Centro</p>,
          },
          {
            id: "b",
            name: "Norte",
            offer: (
              <label>
                Precio Norte
                <input />
              </label>
            ),
            inventory: <p>Existencias Norte</p>,
          },
        ]}
      />,
    );
    const region = screen.getByRole("region", {
      name: "Configuración por sucursal",
    });
    await user.type(
      within(region).getByRole("textbox", { name: "Precio Centro" }),
      "42",
    );
    await user.click(within(region).getByRole("button", { name: "Norte" }));
    expect(within(region).getByText("Existencias Norte")).toBeVisible();
    expect(within(region).getByText("Existencias Centro")).not.toBeVisible();
    await user.click(within(region).getByRole("button", { name: "Centro" }));
    expect(
      within(region).getByRole("textbox", { name: "Precio Centro" }),
    ).toHaveValue("42");
  });
});
