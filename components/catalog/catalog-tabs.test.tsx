import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CatalogTabs } from "./catalog-tabs";

describe("secciones de productos", () => {
  it("enlaza las cuatro secciones y marca solo la actual", () => {
    render(<CatalogTabs current="productos" />);

    const nav = screen.getByRole("navigation", {
      name: "Secciones de productos",
    });
    const links = within(nav).getAllByRole("link");
    expect(
      links.map((link) => [link.textContent, link.getAttribute("href")]),
    ).toEqual([
      ["Productos", "/productos"],
      ["Categorías", "/productos/categorias"],
      ["Inventario", "/productos?vista=inventario"],
      ["Menú público", "/productos/menu"],
    ]);
    expect(links[0]).toHaveAttribute("aria-current", "page");
    expect(
      links.slice(1).every((link) => !link.hasAttribute("aria-current")),
    ).toBe(true);
  });

  it("puede marcar otra sección para reutilizarse fuera del catálogo", () => {
    render(<CatalogTabs current="inventario" />);

    expect(screen.getByRole("link", { name: "Inventario" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });
});
