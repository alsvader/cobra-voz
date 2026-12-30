import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { NewProductForm } from "./new-product-form";
import { branchPriceMessage } from "@/modules/catalog/branch-price";
import type { NewProductState } from "@/modules/catalog/new-product-state";

const branches = [
  { id: "a", name: "Centro" },
  { id: "b", name: "Norte" },
];

function setup(
  action = vi.fn(async (state: NewProductState, data: FormData) => {
    const values: Record<string, string[]> = {};
    for (const [key, value] of data.entries())
      if (typeof value === "string") (values[key] ??= []).push(value);
    return { error: "Error de prueba", values, revision: state.revision + 1 };
  }),
) {
  render(
    <NewProductForm
      action={action}
      branches={branches}
      activeBranchId="a"
      initialKey="key"
      categories={[]}
    />,
  );
  return action;
}

/** Grupo accesible de una sucursal. */
function group(name: string) {
  return screen.getByRole("group", { name: `Configuración de ${name}` });
}

/** Precio propio de la sucursal; solo existe cuando no se hereda. */
function priceField(name: string) {
  return within(group(name)).getByLabelText("Precio de esta sucursal");
}

function submit() {
  return screen.getByRole("button", { name: "Crear producto" });
}

async function fillRequired() {
  const user = userEvent.setup();
  await user.type(screen.getByRole("textbox", { name: "Nombre" }), "Café");
  await user.type(
    screen.getByRole("combobox", { name: "Categoría" }),
    "Bebidas",
  );
  await user.type(
    screen.getByRole("textbox", { name: "Precio de venta" }),
    "50",
  );
}

describe("alta por sucursal", () => {
  it("conserva el conteo independiente al cambiar la selección y recupera datos tras un error", async () => {
    const user = userEvent.setup();
    setup();
    expect(screen.getByRole("checkbox", { name: "Centro" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Norte" })).not.toBeChecked();
    await user.type(screen.getByRole("textbox", { name: "Nombre" }), "Café");
    await user.type(
      screen.getByRole("combobox", { name: "Categoría" }),
      "Bebidas",
    );
    await user.type(
      screen.getByRole("textbox", { name: /Descripción/ }),
      "De olla",
    );
    await user.type(
      screen.getByRole("textbox", { name: "Precio de venta" }),
      "50",
    );
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Tipo" }),
      "bundle",
    );
    const center = screen
      .getByRole("checkbox", { name: "Centro" })
      .closest("div")!;
    await user.click(
      within(center).getByRole("checkbox", { name: "Contar unidades" }),
    );
    expect(
      within(center).getByLabelText("Existencia inicial de Centro"),
    ).toBeRequired();
    expect(
      within(center).getByLabelText("Existencia inicial de Centro"),
    ).toHaveAccessibleDescription(
      "Obligatoria. Escribe un número entero desde 0.",
    );
    await user.type(
      within(center).getByLabelText("Existencia inicial de Centro"),
      "12",
    );
    await user.click(
      within(center).getByRole("checkbox", {
        name: "Visible en el menú público",
      }),
    );
    await user.click(screen.getByRole("checkbox", { name: "Norte" }));
    await user.click(screen.getByRole("checkbox", { name: "Centro" }));
    expect(
      within(center).getByLabelText("Existencia inicial de Centro"),
    ).not.toBeRequired();
    await user.click(screen.getByRole("checkbox", { name: "Centro" }));
    expect(
      within(center).getByLabelText("Existencia inicial de Centro"),
    ).toHaveValue(12);
    await user.click(screen.getByRole("button", { name: "Crear producto" }));
    expect(await screen.findByText("Error de prueba")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Nombre" })).toHaveValue("Café");
    expect(screen.getByRole("textbox", { name: /Descripción/ })).toHaveValue(
      "De olla",
    );
    expect(screen.getByRole("combobox", { name: "Tipo" })).toHaveValue(
      "bundle",
    );
    expect(screen.getByLabelText("Existencia inicial de Centro")).toHaveValue(
      12,
    );
    expect(screen.getByRole("checkbox", { name: "Norte" })).toBeChecked();
    const restoredCenter = screen
      .getByRole("checkbox", { name: "Centro" })
      .closest("div")!;
    expect(
      within(restoredCenter).getByRole("checkbox", {
        name: "Visible en el menú público",
      }),
    ).toBeChecked();
    expect(
      screen.getByRole("button", { name: "Crear producto" }),
    ).toBeEnabled();
  });

  it("hereda el precio base por defecto y no envía precio propio", async () => {
    const user = userEvent.setup();
    const action = setup();
    await fillRequired();
    const center = group("Centro");
    expect(
      within(center).getByRole("checkbox", { name: "Usar el precio de venta" }),
    ).toBeChecked();
    expect(
      within(center).queryByLabelText("Precio de esta sucursal"),
    ).not.toBeInTheDocument();
    await user.click(submit());
    expect(await screen.findByText("Error de prueba")).toBeInTheDocument();
    const data = (action.mock.calls[0][1] as FormData) ?? null;
    expect(data?.get("branch")).toBe("a");
    expect(data?.get("use-base-price-a")).toBe("on");
    // Con herencia no se envía precio propio: el servidor guarda `null`.
    expect(data?.get("price-a")).toBeNull();
  });

  it("envía el precio propio normalizado y bloquea importes inválidos", async () => {
    const user = userEvent.setup();
    const action = setup();
    await fillRequired();
    await user.click(
      within(group("Centro")).getByRole("checkbox", {
        name: "Usar el precio de venta",
      }),
    );
    const price = priceField("Centro");
    expect(price).toBeEnabled();
    await user.type(price, "0");
    expect(submit()).toBeDisabled();
    expect(
      within(group("Centro")).getByText(
        "El precio de Centro debe ser mayor que $0.00.",
      ),
    ).toBeInTheDocument();
    expect(price).toHaveAttribute("aria-invalid", "true");
    await user.clear(price);
    await user.type(price, "65.505");
    expect(submit()).toBeDisabled();
    expect(
      within(group("Centro")).getByText(/máximo dos decimales/),
    ).toBeInTheDocument();
    await user.clear(price);
    await user.type(price, "1,000,000");
    expect(submit()).toBeDisabled();
    expect(
      within(group("Centro")).getByText(/no puede superar/),
    ).toBeInTheDocument();
    await user.clear(price);
    await user.type(price, "65.50");
    expect(submit()).toBeEnabled();
    await user.click(submit());
    expect(await screen.findByText("Error de prueba")).toBeInTheDocument();
    const data = action.mock.calls[0][1] as FormData;
    expect(data.get("use-base-price-a")).toBeNull();
    expect(data.get("price-a")).toBe("65.50");
  });

  it("restaura selección, modo de precio e importe tras un error del servidor", async () => {
    const user = userEvent.setup();
    setup();
    await fillRequired();
    await user.click(screen.getByRole("checkbox", { name: "Norte" }));
    const north = group("Norte");
    await user.click(
      within(north).getByRole("checkbox", { name: "Usar el precio de venta" }),
    );
    await user.type(priceField("Norte"), "65.50");
    await user.click(submit());
    expect(await screen.findByText("Error de prueba")).toBeInTheDocument();
    const restoredNorth = group("Norte");
    expect(screen.getByRole("checkbox", { name: "Norte" })).toBeChecked();
    expect(
      within(restoredNorth).getByRole("checkbox", {
        name: "Usar el precio de venta",
      }),
    ).not.toBeChecked();
    expect(priceField("Norte")).toHaveValue("65.50");
    // Centro siguió heredando: su campo de precio no existe ni se envía.
    expect(
      within(group("Centro")).queryByLabelText("Precio de esta sucursal"),
    ).not.toBeInTheDocument();
    expect(submit()).toBeEnabled();
  });

  it("conserva lo escrito al alternar el modo y al deseleccionar la sucursal", async () => {
    const user = userEvent.setup();
    setup();
    const center = group("Centro");
    const toggle = within(center).getByRole("checkbox", {
      name: "Usar el precio de venta",
    });
    await user.click(toggle);
    await user.type(priceField("Centro"), "70");
    await user.click(toggle);
    expect(
      within(center).queryByLabelText("Precio de esta sucursal"),
    ).not.toBeInTheDocument();
    await user.click(toggle);
    expect(priceField("Centro")).toHaveValue("70");
    await user.click(screen.getByRole("checkbox", { name: "Centro" }));
    expect(
      screen.queryByLabelText("Precio de esta sucursal"),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: "Centro" }));
    expect(priceField("Centro")).toHaveValue("70");
  });

  it("conserva el borrador al heredar si el servidor devuelve un error", async () => {
    const user = userEvent.setup();
    setup();
    await fillRequired();
    const center = group("Centro");
    const toggle = within(center).getByRole("checkbox", {
      name: "Usar el precio de venta",
    });
    await user.click(toggle);
    await user.type(priceField("Centro"), "70");
    // Vuelve a heredar: se envía herencia, pero lo escrito queda de borrador.
    await user.click(toggle);
    await user.click(submit());
    expect(await screen.findByText("Error de prueba")).toBeInTheDocument();
    expect(
      within(group("Centro")).getByRole("checkbox", {
        name: "Usar el precio de venta",
      }),
    ).toBeChecked();
    await user.click(
      within(group("Centro")).getByRole("checkbox", {
        name: "Usar el precio de venta",
      }),
    );
    expect(priceField("Centro")).toHaveValue("70");
  });

  it("una sucursal deseleccionada con precio inválido no bloquea ni se envía", async () => {
    const user = userEvent.setup();
    const action = setup();
    await fillRequired();
    await user.click(screen.getByRole("checkbox", { name: "Norte" }));
    const north = group("Norte");
    await user.click(
      within(north).getByRole("checkbox", { name: "Usar el precio de venta" }),
    );
    await user.type(priceField("Norte"), "0");
    expect(submit()).toBeDisabled();
    await user.click(screen.getByRole("checkbox", { name: "Norte" }));
    expect(submit()).toBeEnabled();
    await user.click(submit());
    expect(await screen.findByText("Error de prueba")).toBeInTheDocument();
    const data = action.mock.calls[0][1] as FormData;
    expect(data.getAll("branch")).toEqual(["a"]);
    // El precio inválido sigue en el borrador, pero no viaja al servidor.
    expect(data.get("price-b")).toBeNull();
  });

  it("identifica la sucursal en la etiqueta y el error del precio", async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole("checkbox", { name: "Norte" }));
    const north = group("Norte");
    await user.click(
      within(north).getByRole("checkbox", { name: "Usar el precio de venta" }),
    );
    const price = priceField("Norte");
    expect(price).toHaveAccessibleName("Precio de esta sucursal");
    await user.type(price, "0");
    expect(price).toHaveAccessibleDescription(
      expect.stringContaining("El precio de Norte debe ser"),
    );
  });
});

describe("mensajes del precio de sucursal", () => {
  it("reutiliza las reglas de importe existentes", () => {
    expect(branchPriceMessage("65.50")).toBeNull();
    expect(branchPriceMessage("0.01")).toBeNull();
    expect(branchPriceMessage("999999.99")).toBeNull();
    expect(branchPriceMessage("")).toMatch(/Escribe el precio/);
    expect(branchPriceMessage("0")).toMatch(/mayor que \$0\.00/);
    expect(branchPriceMessage("-5")).toMatch(/solo números/);
    expect(branchPriceMessage("65,50")).toMatch(/Usa punto/);
    expect(branchPriceMessage("65.505")).toMatch(/máximo dos decimales/);
    expect(branchPriceMessage("1000000")).toMatch(/no puede superar/);
  });

  it("nombra la sucursal del conflicto y cae al genérico sin nombre", () => {
    expect(branchPriceMessage("0", "Norte")).toBe(
      "El precio de Norte debe ser mayor que $0.00.",
    );
    expect(branchPriceMessage("", "Norte")).toBe(
      "Escribe el precio de Norte o marca «Usar el precio de venta».",
    );
    expect(branchPriceMessage("1000000", "Norte")).toBe(
      "El precio de Norte no puede superar $999,999.99.",
    );
    expect(branchPriceMessage("0")).toBe(
      "El precio de esta sucursal debe ser mayor que $0.00.",
    );
    expect(branchPriceMessage("0", "  ")).toBe(
      "El precio de esta sucursal debe ser mayor que $0.00.",
    );
  });
});
