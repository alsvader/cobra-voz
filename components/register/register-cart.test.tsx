import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RegisterCart } from "./register-cart";
import type { BranchCatalogItem } from "@/modules/catalog/service";

const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));

const offers: BranchCatalogItem[] = [
  {
    productId: "11111111-1111-4111-8111-111111111111",
    name: "Taco",
    category: "Tacos",
    kind: "item",
    availability: "available",
    effectivePriceCents: 2000,
    trackStock: false,
    availableUnits: null,
    quantityOnHand: null,
  },
  {
    productId: "22222222-2222-4222-8222-222222222222",
    name: "Agua",
    category: "Bebidas",
    kind: "item",
    availability: "available",
    effectivePriceCents: 1000,
    trackStock: false,
    availableUnits: null,
    quantityOnHand: null,
  },
];

describe("carrito de caja", () => {
  beforeEach(() => {
    push.mockReset();
    vi.stubGlobal("fetch", vi.fn());
  });

  it("cancelar la venta vacía el carrito y no llama al servidor", async () => {
    const user = userEvent.setup();
    render(
      <RegisterCart branchId="branch-1" branchName="Centro" offers={offers} />,
    );
    await user.click(screen.getByRole("button", { name: "Agregar Taco" }));
    await user.click(screen.getByRole("button", { name: "Agregar Agua" }));
    expect(screen.getByText("$30.00")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Cancelar venta" }));
    const dialog = screen.getByRole("alertdialog");
    await user.click(
      within(dialog).getByRole("button", { name: "Cancelar venta" }),
    );

    expect(screen.getByText("$0.00")).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("cerrar la confirmación conserva el carrito y cobrar sí llama", async () => {
    const user = userEvent.setup();
    vi.mocked(fetch).mockResolvedValue(
      new Response(JSON.stringify({ charge: { id: "charge-1" } }), {
        status: 201,
      }),
    );
    render(
      <RegisterCart branchId="branch-1" branchName="Centro" offers={offers} />,
    );
    await user.click(screen.getByRole("button", { name: "Agregar Taco" }));
    await user.click(screen.getByRole("button", { name: "Agregar Agua" }));
    await user.click(screen.getByRole("button", { name: "Cancelar venta" }));
    await user.click(
      within(screen.getByRole("alertdialog")).getByRole("button", {
        name: "Seguir con la venta",
      }),
    );
    expect(screen.getByText("$30.00")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Cobrar" }));
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(String(vi.mocked(fetch).mock.calls[0][0])).toBe(
      "/api/caja/checkout",
    );
    const sent = JSON.parse(String(vi.mocked(fetch).mock.calls[0][1]?.body));
    expect(sent.priceCorrections).toBe(0);
    expect(typeof sent.cartStartedAt).toBe("string");
    expect(push).toHaveBeenCalledWith("/cobro/charge-1");
  });

  it("un total rechazado cuenta como corrección en el siguiente cobro", async () => {
    const user = userEvent.setup();
    vi.mocked(fetch)
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            stale: [{ name: "Taco" }],
            error: { message: "Revisa el total." },
          }),
          { status: 409 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ charge: { id: "charge-2" } }), {
          status: 201,
        }),
      );
    render(
      <RegisterCart branchId="branch-1" branchName="Centro" offers={offers} />,
    );
    await user.click(screen.getByRole("button", { name: "Agregar Taco" }));
    await user.click(screen.getByRole("button", { name: "Cobrar" }));
    expect(screen.getByText(/Revisa Taco/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cobrar" }));
    const sent = JSON.parse(String(vi.mocked(fetch).mock.calls[1][1]?.body));
    expect(sent.priceCorrections).toBe(1);
  });

  it("al volver con el historial del navegador el carrito queda vacío", async () => {
    const user = userEvent.setup();
    render(
      <RegisterCart branchId="branch-1" branchName="Centro" offers={offers} />,
    );
    await user.click(screen.getByRole("button", { name: "Agregar Taco" }));
    expect(screen.getByRole("button", { name: "Cobrar" })).toBeEnabled();
    window.dispatchEvent(new PopStateEvent("popstate"));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Cobrar" })).toBeDisabled();
    });
  });
});
