import { Activity, useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ProductForm } from "./product-form";

const defaults = {
  name: "",
  category: "",
  description: "",
  price: "",
  kind: "item" as const,
};

function Screen() {
  const [mode, setMode] = useState<"visible" | "hidden">("visible");
  return (
    <>
      <button type="button" onClick={() => setMode("hidden")}>
        Salir
      </button>
      <button type="button" onClick={() => setMode("visible")}>
        Volver
      </button>
      <Activity mode={mode}>
        <ProductForm
          action={vi.fn()}
          error={null}
          defaults={defaults}
          submitLabel="Crear producto"
          categories={["Tacos", "Bebidas"]}
        />
      </Activity>
    </>
  );
}

describe("alta de producto", () => {
  it("habilita crear solo con nombre, categoría y precio válidos", async () => {
    const user = userEvent.setup();
    render(<Screen />);
    const button = screen.getByRole("button", { name: "Crear producto" });
    const name = screen.getByRole("textbox", { name: "Nombre" });
    const category = screen.getByRole("combobox", { name: "Categoría" });
    const price = screen.getByRole("textbox", { name: "Precio base" });
    expect(button).toBeDisabled();
    await user.type(name, "Taco");
    await user.type(category, "Nueva categoría");
    await user.type(price, "0");
    expect(button).toBeDisabled();
    await user.clear(price);
    await user.type(price, "55.001");
    expect(button).toBeDisabled();
    await user.clear(price);
    await user.type(price, "55.00");
    expect(button).toBeEnabled();
    await user.clear(name);
    await user.type(name, " ");
    expect(button).toBeDisabled();
    await user.clear(name);
    await user.type(name, "Taco");
    expect(button).toBeEnabled();
    await user.click(screen.getByRole("button", { name: "Salir" }));
    await user.click(screen.getByRole("button", { name: "Volver" }));
    expect(button).toBeDisabled();
  });

  it("al volver a la pantalla el nombre queda vacío", async () => {
    const user = userEvent.setup();
    render(<Screen />);
    const name = screen.getByRole("textbox", { name: "Nombre" });
    await user.type(name, "Taco");
    expect(name).toHaveValue("Taco");

    await user.click(screen.getByRole("button", { name: "Salir" }));
    await user.click(screen.getByRole("button", { name: "Volver" }));

    expect(screen.getByRole("textbox", { name: "Nombre" })).toHaveValue("");
  });

  it("ofrece las categorías del negocio", () => {
    render(
      <ProductForm
        action={vi.fn()}
        error={null}
        defaults={defaults}
        submitLabel="Crear producto"
        categories={["Tacos", "Bebidas"]}
      />,
    );
    const category = screen.getByRole("combobox", { name: "Categoría" });
    const listId = category.getAttribute("list");
    expect(listId).toBeTruthy();
    const options = document
      .getElementById(listId ?? "")
      ?.querySelectorAll("option");
    expect(Array.from(options ?? []).map((option) => option.value)).toEqual([
      "Tacos",
      "Bebidas",
    ]);
  });

  it("la descripción es multilínea y el precio lleva sufijo MXN", () => {
    render(
      <ProductForm
        action={vi.fn()}
        error={null}
        defaults={defaults}
        submitLabel="Crear producto"
        categories={["Tacos"]}
      />,
    );
    const description = screen.getByRole("textbox", { name: /Descripción/ });
    expect(description.tagName).toBe("TEXTAREA");
    expect(description).toHaveAttribute("maxlength", "280");

    const price = screen.getByRole("textbox", { name: "Precio base" });
    expect(price.parentElement).toHaveTextContent("MXN");
  });

  it("la ficha de un producto ya guardado conserva el nombre", async () => {
    const user = userEvent.setup();
    function Edit() {
      const [mode, setMode] = useState<"visible" | "hidden">("visible");
      return (
        <>
          <button type="button" onClick={() => setMode("hidden")}>
            Salir
          </button>
          <button type="button" onClick={() => setMode("visible")}>
            Volver
          </button>
          <Activity mode={mode}>
            <ProductForm
              action={vi.fn()}
              error={null}
              productId="11111111-1111-4111-8111-111111111111"
              defaults={{ ...defaults, name: "Taco" }}
              submitLabel="Guardar ficha"
              categories={["Tacos"]}
            />
          </Activity>
        </>
      );
    }
    render(<Edit />);
    await user.click(screen.getByRole("button", { name: "Salir" }));
    await user.click(screen.getByRole("button", { name: "Volver" }));
    expect(screen.getByRole("textbox", { name: "Nombre" })).toHaveValue("Taco");
  });
});
