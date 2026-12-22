import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { MenuBranchSelector } from "./menu-branch-selector";

describe("sucursales del menú", () => {
  it("alterna la sucursal seleccionada y conserva sus campos sin guardar", async () => {
    const user = userEvent.setup();
    render(
      <MenuBranchSelector
        initialBranchId="a"
        branches={[
          {
            id: "a",
            name: "Centro",
            content: (
              <label>
                Dirección Centro
                <input />
              </label>
            ),
          },
          {
            id: "b",
            name: "Norte",
            content: (
              <label>
                Dirección Norte
                <input />
              </label>
            ),
          },
        ]}
      />,
    );
    await user.type(
      screen.getByRole("textbox", { name: "Dirección Centro" }),
      "Calle 1",
    );
    await user.click(screen.getByRole("button", { name: "Norte" }));
    expect(screen.getByRole("button", { name: "Norte" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await user.click(screen.getByRole("button", { name: "Centro" }));
    expect(
      screen.getByRole("textbox", { name: "Dirección Centro" }),
    ).toHaveValue("Calle 1");
  });
});
