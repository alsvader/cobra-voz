import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { InventoryList, type InventoryRow } from "./inventory-list";

const branchId = "branch-1";

const rows: InventoryRow[] = [
  {
    productId: "11111111-1111-4111-8111-111111111111",
    name: "Capuchino",
    category: "Bebidas",
    photoObjectKey: null,
    trackStock: true,
    quantityOnHand: 0,
    soldOut: true,
  },
  {
    productId: "22222222-2222-4222-8222-222222222222",
    name: "Croissant",
    category: "Pan dulce",
    photoObjectKey: null,
    trackStock: false,
    quantityOnHand: null,
    soldOut: false,
  },
  {
    productId: "33333333-3333-4333-8333-333333333333",
    name: "Chocolate caliente con malvaviscos y canela",
    category: "Bebidas",
    photoObjectKey: "merchant/photo.png",
    trackStock: true,
    quantityOnHand: 1,
    soldOut: false,
  },
  {
    productId: "44444444-4444-4444-8444-444444444444",
    name: "Pay de queso",
    category: "Postres",
    photoObjectKey: null,
    trackStock: false,
    quantityOnHand: null,
    soldOut: true,
  },
];

function cards() {
  return within(screen.getByRole("list", { name: "Existencias" })).getAllByRole(
    "article",
  );
}

describe("inventario de la sucursal", () => {
  it("separa el cero agotado de la oferta sin conteo", () => {
    render(<InventoryList branchId={branchId} rows={rows} />);

    const [capuchino, croissant, chocolate, pay] = cards();
    expect(capuchino).toHaveTextContent("0 unidades");
    expect(within(capuchino).getByText("Agotado")).toBeInTheDocument();
    expect(croissant).toHaveTextContent("Sin control de unidades");
    expect(within(croissant).queryByText("Agotado")).toBeNull();
    expect(chocolate).toHaveTextContent("1 unidad");
    expect(pay).toHaveTextContent("Sin control de unidades");
    expect(within(pay).getByText("Agotado")).toBeInTheDocument();
  });

  it("enlaza a la sección de la ficha sin editar en la lista", () => {
    render(<InventoryList branchId={branchId} rows={rows} />);

    const [capuchino, croissant] = cards();
    expect(
      within(capuchino).getByRole("link", { name: "Ajustar Capuchino" }),
    ).toHaveAttribute(
      "href",
      `/productos/${rows[0].productId}#existencias-${branchId}`,
    );
    expect(
      within(croissant).getByRole("link", { name: "Configurar Croissant" }),
    ).toHaveAttribute(
      "href",
      `/productos/${rows[1].productId}#oferta-${branchId}`,
    );
    expect(screen.queryByRole("spinbutton")).toBeNull();
    expect(screen.queryByRole("button", { name: /guardar/i })).toBeNull();
  });

  it("muestra el nombre completo, sin recortar", () => {
    render(<InventoryList branchId={branchId} rows={rows} />);

    const heading = screen.getAllByRole("heading", {
      name: "Chocolate caliente con malvaviscos y canela",
    })[0];
    expect(heading).not.toHaveClass("truncate");
  });

  it("sin coincidencias ofrece limpiar los filtros", () => {
    render(<InventoryList branchId={branchId} rows={rows} />);

    const search = screen.getByRole("searchbox", {
      name: "Buscar en el inventario",
    });
    fireEvent.change(search, { target: { value: "zzz" } });
    expect(screen.getByText("Ningún producto coincide")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Limpiar filtros" }));
    expect(search).toHaveValue("");
    expect(search).toHaveFocus();
    expect(cards()).toHaveLength(4);
  });

  it("pinta los accesos de gestión solo en mobile, antes de la lista", () => {
    render(
      <InventoryList
        branchId={branchId}
        rows={rows}
        shortcuts={<nav aria-label="Gestión de productos" />}
      />,
    );

    const nav = screen.getByRole("navigation", {
      name: "Gestión de productos",
    });
    expect(nav.parentElement).toHaveClass("md:hidden");
    expect(
      nav.compareDocumentPosition(
        screen.getByRole("list", { name: "Existencias" }),
      ) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("filtra por las categorías de esta sucursal, junto con la búsqueda", () => {
    render(<InventoryList branchId={branchId} rows={rows} />);

    const chips = screen.getByRole("group", { name: "Categoría" });
    expect(
      within(chips)
        .getAllByRole("button")
        .map((chip) => chip.textContent),
    ).toEqual(["Todos", "Bebidas", "Pan dulce", "Postres"]);

    fireEvent.click(within(chips).getByRole("button", { name: "Bebidas" }));
    expect(
      cards().map((card) => card.querySelector("h3")?.textContent),
    ).toEqual(["Capuchino", "Chocolate caliente con malvaviscos y canela"]);

    const search = screen.getByRole("searchbox", {
      name: "Buscar en el inventario",
    });
    fireEvent.change(search, { target: { value: "choco" } });
    expect(cards()).toHaveLength(1);

    fireEvent.change(search, { target: { value: "croissant" } });
    expect(screen.getByText("Ningún producto coincide")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Limpiar filtros" }));
    expect(
      within(chips).getByRole("button", { name: "Todos" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(cards()).toHaveLength(4);
  });
});
