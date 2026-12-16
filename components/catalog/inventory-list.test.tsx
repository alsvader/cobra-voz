import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { InventoryList, type InventoryRow } from "./inventory-list";

const branchId = "branch-1";

const rows: InventoryRow[] = [
  {
    productId: "11111111-1111-4111-8111-111111111111",
    name: "Capuchino",
    photoObjectKey: null,
    trackStock: true,
    quantityOnHand: 0,
    soldOut: true,
  },
  {
    productId: "22222222-2222-4222-8222-222222222222",
    name: "Croissant",
    photoObjectKey: null,
    trackStock: false,
    quantityOnHand: null,
    soldOut: false,
  },
];

describe("inventario de la sucursal", () => {
  it("separa el cero agotado de la oferta sin conteo", () => {
    render(<InventoryList branchId={branchId} rows={rows} />);

    expect(screen.getAllByText("0").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Agotado").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Sin control de unidades").length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: "Ajustar" })[0]).toHaveAttribute(
      "href",
      `/productos/${rows[0].productId}#existencias-${branchId}`,
    );
    expect(screen.getAllByRole("link", { name: "Configurar" })[0]).toHaveAttribute(
      "href",
      `/productos/${rows[1].productId}#oferta-${branchId}`,
    );
  });
});
