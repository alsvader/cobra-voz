import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CategoryDesk } from "./category-desk";
import { PAGE_SIZE } from "./show-more";

const categories = [
  { id: "c1", name: "Bebidas", productCount: 3 },
  { id: "c2", name: "Pan dulce", productCount: 0 },
  { id: "c3", name: "Paquetes", productCount: 1 },
];

const noop = () => {};

function renderDesk(props?: Partial<Parameters<typeof CategoryDesk>[0]>) {
  return render(
    <CategoryDesk
      categories={categories}
      error={null}
      draftName=""
      createAction={noop}
      renameAction={noop}
      {...props}
    />,
  );
}

describe("categorías del negocio", () => {
  it("lista cada categoría con su conteo real en filas compactas", () => {
    renderDesk();

    const list = screen.getByRole("list");
    const items = within(list).getAllByRole("listitem");
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveTextContent("Bebidas");
    expect(items[0]).toHaveTextContent("3 productos");
    expect(items[1]).toHaveTextContent("Pan dulce");
    expect(items[1]).toHaveTextContent("Sin productos");
    expect(items[2]).toHaveTextContent("1 producto");
    expect(
      screen.queryByRole("button", { name: "Guardar nombre" }),
    ).not.toBeInTheDocument();
  });

  it("abre la edición del nombre al seleccionar la fila y la cierra con Cancelar", () => {
    renderDesk();

    const row = screen.getByRole("button", { name: /Bebidas/ });
    expect(row).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(row);

    expect(row).toHaveAttribute("aria-expanded", "true");
    const field = screen.getByLabelText("Nombre");
    expect(field).toHaveValue("Bebidas");
    expect(field).toHaveFocus();
    const form = field.closest("form")!;
    expect(
      within(form).getByRole("button", { name: "Guardar nombre" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(
      screen.queryByRole("button", { name: "Guardar nombre" }),
    ).not.toBeInTheDocument();
    expect(row).toHaveAttribute("aria-expanded", "false");
  });

  it("mantiene el formulario de alta con el borrador y el error", () => {
    renderDesk({
      error: "Ya existe una categoría con ese nombre.",
      draftName: "Postres",
    });

    expect(screen.getByText("Revisa la categoría")).toBeInTheDocument();
    expect(
      screen.getByText("Ya existe una categoría con ese nombre."),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Nueva categoría")).toHaveValue("Postres");
    expect(
      screen.getByRole("button", { name: "Agregar categoría" }),
    ).toBeEnabled();
  });

  it("deshabilita Agregar categoría mientras el nombre esté vacío", () => {
    renderDesk();

    const field = screen.getByLabelText("Nueva categoría");
    const button = screen.getByRole("button", { name: "Agregar categoría" });
    expect(button).toBeDisabled();

    fireEvent.change(field, { target: { value: "   " } });
    expect(button).toBeDisabled();

    fireEvent.change(field, { target: { value: "Postres" } });
    expect(button).toBeEnabled();
  });

  it("muestra el estado vacío y conserva el alta", () => {
    renderDesk({ categories: [] });

    expect(screen.getByText("Aún no tienes categorías")).toBeInTheDocument();
    expect(screen.getByLabelText("Nueva categoría")).toBeInTheDocument();
    expect(
      screen.queryByLabelText("Buscar categorías"),
    ).not.toBeInTheDocument();
  });

  it("filtra la lista por nombre y limpia la búsqueda", () => {
    renderDesk();

    const search = screen.getByLabelText("Buscar categorías");
    fireEvent.change(search, { target: { value: "pan" } });

    const list = screen.getByRole("list");
    expect(within(list).getAllByRole("listitem")).toHaveLength(1);
    expect(list).toHaveTextContent("Pan dulce");

    fireEvent.change(search, { target: { value: "zzz" } });
    expect(screen.getByText("Ninguna categoría coincide")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Limpiar búsqueda" }));
    expect(screen.getByLabelText("Buscar categorías")).toHaveFocus();
    expect(
      within(screen.getByRole("list")).getAllByRole("listitem"),
    ).toHaveLength(3);
  });

  it("corta el listado en tandas y devuelve el foco a la primera fila nueva", () => {
    const many = Array.from({ length: PAGE_SIZE + 5 }, (_, i) => ({
      id: `c${i}`,
      name: `Categoría ${String(i + 1).padStart(2, "0")}`,
      productCount: i,
    }));
    renderDesk({ categories: many });

    const list = screen.getByRole("list", { hidden: false });
    expect(within(list).getAllByRole("listitem")).toHaveLength(PAGE_SIZE);
    expect(
      screen.getByText(`Mostrando ${PAGE_SIZE} de ${PAGE_SIZE + 5} categorías`),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Mostrar más" }));
    expect(within(list).getAllByRole("listitem")).toHaveLength(PAGE_SIZE + 5);
    expect(document.activeElement).toHaveTextContent(
      `Categoría ${PAGE_SIZE + 1}`,
    );
  });

  it("abre la edición con el id de la categoría en el formulario", () => {
    renderDesk();

    fireEvent.click(screen.getByRole("button", { name: /Pan dulce/ }));
    const form = screen.getByLabelText("Nombre").closest("form")!;
    expect(form.querySelector('input[name="categoryId"]')).toHaveValue("c2");
    expect(form.querySelector('input[name="name"]')).toHaveValue("Pan dulce");
  });
});
