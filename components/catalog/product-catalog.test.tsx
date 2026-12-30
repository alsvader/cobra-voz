import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { ProductSummary } from "@/modules/catalog/service";
import { PRODUCT_PAGE_SIZE, ProductCatalog } from "./product-catalog";

const products: ProductSummary[] = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    name: "Café de olla",
    category: "Bebidas",
    basePriceCents: 4200,
    costCents: null,
    kind: "item",
    photoObjectKey: "merchant/product.png",
    archivedAt: null,
    offerCount: 2,
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    name: "Paquete desayuno",
    category: "Paquetes",
    basePriceCents: 8900,
    costCents: null,
    kind: "bundle",
    photoObjectKey: null,
    archivedAt: null,
    offerCount: 1,
  },
];

function rows() {
  return within(screen.getByRole("list", { name: "Productos" })).getAllByRole(
    "link",
  );
}

describe("catálogo de productos", () => {
  it("muestra precio base explícito, sucursales y enlace a la ficha", () => {
    render(<ProductCatalog products={products} />);

    const [cafe, paquete] = rows();
    expect(cafe).toHaveAttribute("href", `/productos/${products[0].id}`);
    expect(cafe).toHaveTextContent("Precio de venta");
    expect(cafe).toHaveTextContent("$42.00");
    expect(cafe).toHaveTextContent("2 sucursales");
    expect(cafe.querySelector("img")).toHaveAttribute(
      "src",
      `/api/productos/${products[0].id}/foto`,
    );
    expect(paquete).toHaveTextContent("Paquetes · Paquete");
    expect(paquete).toHaveTextContent("1 sucursal");
    expect(paquete.querySelector("img")).toBeNull();
  });

  it("distingue reservas y productos sin asignar en la sucursal activa", () => {
    render(
      <ProductCatalog
        products={products}
        branchName="Centro"
        offers={[
          {
            productId: products[0].id,
            name: products[0].name,
            category: products[0].category,
            kind: "item",
            availability: "available",
            effectivePriceCents: 5000,
            trackStock: true,
            quantityOnHand: 5,
            quantityReserved: 2,
            availableUnits: 3,
          },
        ]}
      />,
    );
    expect(rows()[0]).toHaveTextContent(
      "5 físicas · 2 reservadas · 3 disponibles",
    );
    expect(rows()[0]).toHaveTextContent("$50.00");
    expect(rows()[1]).toHaveTextContent("Sin asignar");
    expect(rows()[1]).toHaveTextContent("Precio de venta");
    expect(rows()[1]).not.toHaveTextContent("Precio de sucursal");
    const table = screen.getByRole("table", { hidden: true });
    const unassignedRow = within(table).getAllByRole("row", {
      hidden: true,
    })[2];
    expect(unassignedRow).toHaveTextContent("Precio de venta");
    fireEvent.change(screen.getByLabelText("Filtrar existencias"), {
      target: { value: "sin_asignar" },
    });
    expect(rows()).toHaveLength(1);
    expect(rows()[0]).toHaveTextContent("Paquete desayuno");
  });

  it("filtra por categoría real sin cambiar el catálogo", () => {
    render(<ProductCatalog products={products} />);

    expect(screen.getByRole("button", { name: "Todos" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(
      screen.getByRole("button", { name: "Paquetes" }).querySelector("svg"),
    ).toHaveAttribute("aria-hidden", "true");
    expect(
      screen.getByRole("button", { name: "Todos" }).querySelector("svg"),
    ).toBeNull();
    expect(
      screen.getByRole("button", { name: "Paquetes" }).querySelector("svg"),
    ).toHaveClass("text-primary");
    fireEvent.click(screen.getByRole("button", { name: "Paquetes" }));
    expect(
      screen.getByRole("button", { name: "Paquetes" }).querySelector("svg"),
    ).not.toHaveClass("text-primary");
    expect(rows()).toHaveLength(1);
    expect(rows()[0]).toHaveTextContent("Paquete desayuno");
  });

  it("muestra los chips aunque solo haya una categoría", () => {
    render(<ProductCatalog products={[products[0]]} />);

    expect(screen.getByRole("button", { name: "Todos" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Bebidas" })).toBeInTheDocument();
  });

  it("sin coincidencias ofrece limpiar filtros y regresa el foco a la búsqueda", () => {
    render(<ProductCatalog products={products} />);

    const search = screen.getByRole("searchbox", { name: "Buscar productos" });
    fireEvent.change(search, { target: { value: "zzz" } });
    expect(screen.getByText("Ningún producto coincide")).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Productos" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Limpiar filtros" }));
    expect(search).toHaveValue("");
    expect(search).toHaveFocus();
    expect(rows()).toHaveLength(2);
  });

  it("pinta los accesos solo en mobile, entre los filtros y la lista", () => {
    render(
      <ProductCatalog
        products={products}
        shortcuts={<nav aria-label="Gestión de productos" />}
      />,
    );

    const nav = screen.getByRole("navigation", {
      name: "Gestión de productos",
    });
    const chips = screen.getByRole("group", { name: "Categoría" });
    const list = screen.getByRole("list", { name: "Productos" });
    const follows = (a: Node, b: Node) =>
      Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

    expect(nav.parentElement).toHaveClass("md:hidden");
    expect(follows(chips, nav)).toBe(true);
    expect(follows(nav, list)).toBe(true);
  });

  it("pone la acción de alta en la franja de herramientas solo desde desktop", () => {
    render(
      <ProductCatalog
        products={products}
        action={<button type="button">Agregar producto</button>}
      />,
    );

    const action = screen.getByRole("button", { name: "Agregar producto" });
    const chips = screen.getByRole("group", { name: "Categoría" });
    expect(action.parentElement).toHaveClass("hidden", "xl:flex");
    expect(action.parentElement?.parentElement).toBe(chips.parentElement);
  });

  it("la tabla amplia enlaza el nombre y deja la flecha fuera del orden de tabulación", () => {
    render(<ProductCatalog products={products} />);

    const table = screen.getByRole("table");
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((cell) => cell.textContent),
    ).toEqual([
      "Producto",
      "Categoría",
      "Precio de venta",
      "Sucursales",
      "Editar",
    ]);
    const [cafe] = within(table).getAllByRole("row").slice(1);
    const cells = within(cafe).getAllByRole("cell");
    expect(within(cells[0]).getByRole("link")).toHaveAttribute(
      "href",
      `/productos/${products[0].id}`,
    );
    expect(cells[3]).toHaveTextContent(/^2$/);
    const arrow = cells[4].querySelector("a");
    expect(arrow).toHaveAttribute("tabindex", "-1");
    expect(arrow).toHaveAttribute("aria-hidden", "true");
  });

  describe("mostrar más", () => {
    const many: ProductSummary[] = Array.from({ length: 70 }, (_, index) => ({
      ...products[0],
      id: `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`,
      name: `Producto ${String(index + 1).padStart(2, "0")}`,
      category: index === 64 ? "Temporada" : "Bebidas",
    }));

    it("muestra tandas de 30 y enfoca la primera fila nueva", () => {
      render(<ProductCatalog products={many} />);

      expect(rows()).toHaveLength(PRODUCT_PAGE_SIZE);
      expect(
        screen.getByText("Mostrando 30 de 70 productos"),
      ).toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: "Mostrar más" }));
      expect(rows()).toHaveLength(60);
      expect(rows()[30]).toHaveFocus();
      expect(rows()[30]).toHaveTextContent("Producto 31");

      fireEvent.click(screen.getByRole("button", { name: "Mostrar más" }));
      expect(rows()).toHaveLength(70);
      expect(
        screen.getByText("Mostrando 70 de 70 productos"),
      ).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Mostrar más" })).toBeNull();
    });

    it("busca y filtra en todo el catálogo, no solo en lo mostrado", () => {
      render(<ProductCatalog products={many} />);

      const search = screen.getByRole("searchbox", {
        name: "Buscar productos",
      });
      fireEvent.change(search, { target: { value: "Producto 65" } });
      expect(rows()).toHaveLength(1);
      expect(rows()[0]).toHaveTextContent("Producto 65");

      fireEvent.change(search, { target: { value: "" } });
      fireEvent.click(screen.getByRole("button", { name: "Temporada" }));
      expect(rows()).toHaveLength(1);
      expect(rows()[0]).toHaveTextContent("Producto 65");
      expect(screen.queryByText(/Mostrando/)).toBeNull();
    });

    it("vuelve a la primera tanda al cambiar el filtro", () => {
      render(<ProductCatalog products={many} />);

      fireEvent.click(screen.getByRole("button", { name: "Mostrar más" }));
      expect(rows()).toHaveLength(60);
      fireEvent.click(screen.getByRole("button", { name: "Bebidas" }));
      expect(rows()).toHaveLength(PRODUCT_PAGE_SIZE);
      expect(
        screen.getByText("Mostrando 30 de 69 productos"),
      ).toBeInTheDocument();
    });
  });
});
