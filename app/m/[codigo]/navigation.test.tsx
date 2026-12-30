import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import MenuPage from "./page";
import PurchasesPage from "./compras/page";
import type { ReactElement } from "react";

type AsyncElement = ReactElement<
  Record<string, unknown>,
  (props: Record<string, unknown>) => Promise<ReactElement>
>;
async function resolveServerChild(
  element: ReactElement,
): Promise<ReactElement> {
  const child = (element.props as { children: AsyncElement }).children;
  return child.type(child.props);
}

const { getPublicMenu } = vi.hoisted(() => ({ getPublicMenu: vi.fn() }));
vi.mock("@/modules/menu/service", () => ({ getPublicMenu }));
vi.mock("@/modules/menu/share", () => ({ getPublicMenuShareData: vi.fn() }));
vi.mock("@/adapters/db/client", () => ({ getDb: () => ({}) }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  notFound: vi.fn(),
}));

const code = "a".repeat(32);
const branch = {
  id: "centro",
  name: "Centro",
  address: null,
  ordersPaused: false,
};
const plaza = {
  id: "plaza",
  name: "Plaza",
  address: null,
  ordersPaused: false,
};

describe("navegación de páginas públicas", () => {
  beforeEach(() => {
    window.localStorage.clear();
    getPublicMenu.mockReset();
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue({ ok: true, json: async () => ({ orders: [] }) }),
    );
  });

  it("conserva la vista del pedido al elegir sucursal desde un enlace directo", async () => {
    getPublicMenu.mockResolvedValue({
      kind: "choose",
      merchantName: "Tienda",
      publicCode: code,
      branches: [branch, plaza],
    });
    const boundary = await resolveServerChild(
      MenuPage({
        params: Promise.resolve({ codigo: code }),
        searchParams: Promise.resolve({ vista: "pedido" }),
      }),
    );
    render(await resolveServerChild(boundary));
    expect(
      await screen.findByRole("heading", { name: "Elige sucursal" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Centro" })).toHaveAttribute(
      "href",
      `/m/${code}?sucursal=centro&vista=pedido`,
    );
  });

  it("usa la sucursal resuelta para mostrar el carrito en Mis compras sin parámetro", async () => {
    getPublicMenu.mockResolvedValue({
      kind: "open",
      merchantName: "Tienda",
      publicCode: code,
      branch,
      branches: [branch],
    });
    window.localStorage.setItem(
      `cobravoz.carrito.${code}.centro`,
      JSON.stringify({ producto: 2 }),
    );
    render(
      await resolveServerChild(
        PurchasesPage({
          params: Promise.resolve({ codigo: code }),
          searchParams: Promise.resolve({}),
        }),
      ),
    );
    const navigation = await screen.findByRole("navigation", {
      name: "Navegación de compras",
    });
    expect(
      within(navigation).getByRole("link", { name: "Tu pedido (2)" }),
    ).toHaveAttribute("href", `/m/${code}?sucursal=centro&vista=pedido`);
    expect(
      within(navigation).getByRole("link", { name: "Menú" }),
    ).toHaveAttribute("href", `/m/${code}?sucursal=centro`);
  });
});
