import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { NewProductForm } from "./new-product-form";
import type { NewProductState } from "@/modules/catalog/new-product-state";

const branches = [
  { id: "a", name: "Centro" },
  { id: "b", name: "Norte" },
];

describe("alta por sucursal", () => {
  it("conserva el conteo independiente al cambiar la selección y recupera datos tras un error", async () => {
    const user = userEvent.setup();
    const action = vi.fn(async (state: NewProductState, data: FormData) => {
      const values: Record<string, string[]> = {};
      for (const [key, value] of data.entries())
        if (typeof value === "string") (values[key] ??= []).push(value);
      return { error: "Error de prueba", values, revision: state.revision + 1 };
    });
    render(
      <NewProductForm
        action={action}
        branches={branches}
        activeBranchId="a"
        initialKey="key"
        categories={[]}
      />,
    );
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
    await user.type(screen.getByRole("textbox", { name: "Precio base" }), "50");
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
});
