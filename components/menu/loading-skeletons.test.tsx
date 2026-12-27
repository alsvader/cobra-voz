import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { renderToString } from "react-dom/server";
import {
  ConfirmSkeletonContent,
  MenuPageSkeletonContent,
  MenuSkeletonContent,
  PurchaseRowsSkeleton,
  PurchasesSkeletonContent,
  TrackingSkeletonContent,
} from "./loading-skeletons";

const code = "a".repeat(32);
afterEach(() => {
  cleanup();
  window.sessionStorage.clear();
  window.history.replaceState(null, "", "/");
});

describe("carga del menú público", () => {
  it("renderiza la confirmación desde el servidor cuando esa vista está activa", () => {
    const markup = renderToString(<MenuPageSkeletonContent initialReviewing />);
    expect(markup).toContain("Cargando confirmación del pedido");
    expect(markup).not.toContain("Cargando menú");
  });

  it("selecciona la confirmación guardada solo para la sucursal correspondiente", () => {
    window.sessionStorage.setItem(`cobravoz.vista.confirmar.${code}`, "centro");
    window.history.replaceState(null, "", `/m/${code}?sucursal=centro`);
    const view = render(<MenuPageSkeletonContent />);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Cargando confirmación del pedido",
    );
    view.unmount();
    window.history.replaceState(null, "", `/m/${code}?sucursal=otra`);
    render(<MenuPageSkeletonContent />);
    expect(screen.getByRole("status")).toHaveTextContent("Cargando menú");
  });

  it("refleja la cuadrícula adaptable del catálogo sin mostrar un carrito ficticio", () => {
    const { container } = render(<MenuSkeletonContent />);
    expect(screen.getByRole("status")).toHaveTextContent("Cargando menú");
    const grid = container.querySelector(".grid-cols-2");
    expect(grid).toHaveClass(
      "md:grid-cols-3",
      "lg:grid-cols-4",
      "lg:gap-x-6",
      "lg:gap-y-6",
    );
    expect(container.querySelector(".fixed")).not.toBeInTheDocument();
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });

  it.each([
    ["catálogo", MenuSkeletonContent, "Cargando menú"],
    [
      "confirmación",
      ConfirmSkeletonContent,
      "Cargando confirmación del pedido",
    ],
    ["compras", PurchasesSkeletonContent, "Cargando compras"],
    ["lista de compras", PurchaseRowsSkeleton, "Cargando tus compras"],
    ["seguimiento", TrackingSkeletonContent, "Cargando seguimiento del pedido"],
  ])(
    "anuncia la carga de %s sin controles interactivos",
    (_name, Component, label) => {
      render(<Component />);
      expect(screen.getByRole("status")).toHaveTextContent(label);
      expect(screen.queryAllByRole("button")).toHaveLength(0);
      expect(screen.queryAllByRole("link")).toHaveLength(0);
    },
  );
});
