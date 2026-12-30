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
  cost: "",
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
    const price = screen.getByRole("textbox", { name: "Precio de venta" });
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

    const price = screen.getByRole("textbox", { name: "Precio de venta" });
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

  it("sin contenido lateral conserva una sola columna, como en la edición", () => {
    const { container } = render(
      <ProductForm
        action={vi.fn()}
        error={null}
        defaults={defaults}
        submitLabel="Crear producto"
        categories={["Tacos"]}
      />,
    );
    const form = container.querySelector("form")!;
    expect(form.className).not.toMatch(/lg:grid/);
    // El botón sigue al final del flujo de lectura y tabulación.
    expect(form.lastElementChild).toContainElement(
      screen.getByRole("button", { name: "Crear producto" }),
    );
  });

  it("con sucursales organiza dos columnas y deja el botón al final de la segunda", () => {
    render(
      <ProductForm
        action={vi.fn()}
        error={null}
        defaults={defaults}
        submitLabel="Crear producto"
        categories={["Tacos"]}
        aside={<fieldset aria-label="Sucursales" />}
      >
        <input type="hidden" name="idempotencyKey" value="key" />
      </ProductForm>,
    );
    const element = document.querySelector("form")!;
    expect(element.className).toMatch(/lg:grid/);
    expect(element.className).toMatch(/lg:grid-cols-/);
    // Los datos generales quedan antes que sucursales en el orden del DOM.
    const columns = element.querySelectorAll(":scope > div");
    expect(columns).toHaveLength(2);
    expect(columns[0]).toContainElement(
      screen.getByRole("textbox", { name: "Nombre" }),
    );
    expect(columns[1]).toContainElement(
      screen.getByRole("group", { name: "Sucursales" }),
    );
    expect(columns[1].lastElementChild).toBe(
      screen.getByRole("button", { name: "Crear producto" }),
    );
  });

  it("el aviso de error ocupa las dos columnas del alta", () => {
    render(
      <ProductForm
        action={vi.fn()}
        error="Ya tienes un producto activo con ese nombre."
        defaults={defaults}
        submitLabel="Crear producto"
        categories={["Tacos"]}
        aside={<fieldset aria-label="Sucursales" />}
      />,
    );
    const notice = screen.getByRole("alert");
    expect(notice.className).toMatch(/lg:col-span-2/);
    expect(document.querySelector("form")!.firstElementChild).toBe(notice);
  });

  it("el costo es opcional: vacío no bloquea, inválido sí", async () => {
    const user = userEvent.setup();
    render(
      <ProductForm
        action={vi.fn()}
        error={null}
        defaults={defaults}
        submitLabel="Crear producto"
        categories={["Tacos"]}
      />,
    );
    const button = screen.getByRole("button", { name: "Crear producto" });
    const cost = screen.getByRole("textbox", { name: /Precio de compra/ });
    // «(opcional)» queda fuera del nombre accesible, como en TextField.
    expect(cost).toHaveAccessibleName("Precio de compra");
    expect(cost).toHaveAccessibleDescription(
      expect.stringContaining("Solo lo ves tú"),
    );
    expect(cost.parentElement).toHaveTextContent("MXN");
    await user.type(screen.getByRole("textbox", { name: "Nombre" }), "Taco");
    await user.type(
      screen.getByRole("combobox", { name: "Categoría" }),
      "Tacos",
    );
    await user.type(
      screen.getByRole("textbox", { name: "Precio de venta" }),
      "50",
    );
    // Sin costo capturado el alta sigue disponible.
    expect(button).toBeEnabled();
    await user.type(cost, "30.505");
    expect(button).toBeDisabled();
    expect(
      screen.getByText(/Escribe el precio de compra solo con números/),
    ).toBeVisible();
    expect(cost).toHaveAttribute("aria-invalid", "true");
    await user.clear(cost);
    await user.type(cost, "30.50");
    expect(button).toBeEnabled();
    expect(cost).not.toHaveAttribute("aria-invalid");
  });

  it("acepta costo cero, que un precio rechazaría", async () => {
    const user = userEvent.setup();
    render(
      <ProductForm
        action={vi.fn()}
        error={null}
        defaults={{ ...defaults, price: "50" }}
        submitLabel="Crear producto"
        categories={["Tacos"]}
      />,
    );
    await user.type(screen.getByRole("textbox", { name: "Nombre" }), "Taco");
    await user.type(
      screen.getByRole("combobox", { name: "Categoría" }),
      "Tacos",
    );
    await user.type(
      screen.getByRole("textbox", { name: /Precio de compra/ }),
      "0",
    );
    expect(
      screen.getByRole("button", { name: "Crear producto" }),
    ).toBeEnabled();
    expect(
      screen.queryByText(/Escribe el precio de compra solo con números/),
    ).not.toBeInTheDocument();
  });

  it("la edición muestra el costo guardado sin alterar el precio", () => {
    render(
      <ProductForm
        action={vi.fn()}
        error={null}
        productId="11111111-1111-4111-8111-111111111111"
        defaults={{ ...defaults, name: "Taco", price: "50.00", cost: "30.00" }}
        submitLabel="Guardar ficha"
        categories={["Tacos"]}
      />,
    );
    expect(
      screen.getByRole("textbox", { name: /Precio de compra/ }),
    ).toHaveValue("30.00");
    expect(
      screen.getByRole("textbox", { name: "Precio de venta" }),
    ).toHaveValue("50.00");
  });

  it("el precio de compra aparece antes que el de venta", () => {
    render(
      <ProductForm
        action={vi.fn()}
        error={null}
        defaults={defaults}
        submitLabel="Crear producto"
        categories={["Tacos"]}
      />,
    );
    const inputs = Array.from(
      document.querySelectorAll<HTMLInputElement>("form input[name]"),
    );
    const costIndex = inputs.findIndex((input) => input.name === "cost");
    const priceIndex = inputs.findIndex((input) => input.name === "price");
    expect(costIndex).toBeGreaterThanOrEqual(0);
    expect(priceIndex).toBeGreaterThanOrEqual(0);
    expect(costIndex).toBeLessThan(priceIndex);
  });
});
