import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { OfferPriceFields } from "./offer-price-fields";

describe("precio de la oferta", () => {
  it("solo permite editar el precio particular cuando no se usa el precio base", async () => {
    const user = userEvent.setup();
    render(<OfferPriceFields priceCentsOverride={null} />);
    const checkbox = screen.getByRole("checkbox", {
      name: "Usar el precio de venta",
    });
    const price = screen.getByRole("textbox", {
      name: "Precio de esta sucursal",
    });
    expect(price).toBeDisabled();
    await user.click(checkbox);
    expect(price).toBeEnabled();
    await user.type(price, "35.50");
    await user.click(checkbox);
    expect(price).toBeDisabled();
    await user.click(checkbox);
    expect(price).toHaveValue("35.50");
  });
});
