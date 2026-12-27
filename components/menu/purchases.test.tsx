import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Purchases } from "./purchases";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
const code = "a".repeat(32);
const tokens = Array.from({ length: 10 }, (_, index) =>
  index.toString(16).padStart(32, "0"),
);
const storageKey = `cobravoz.pedidos.${code}`;
function purchase(token: string) {
  const index = Number.parseInt(token, 16);
  return {
    token,
    merchantName: "Café",
    reference: null,
    createdAt: `2026-01-${String(index + 1).padStart(2, "0")}T12:00:00Z`,
    totalCents: 1000,
    lines: [{ name: `Producto ${index}`, quantity: 1, photoUrl: null }],
  };
}
describe("Mis compras", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.localStorage.setItem(
      storageKey,
      JSON.stringify(tokens.map((token) => ({ token }))),
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  it("incluye Menú antes de Mis compras y Tu pedido en la navegación", () => {
    const branch = {
      id: "centro",
      name: "Centro",
      address: null,
      ordersPaused: false,
    };
    const key = `cobravoz.carrito.${code}.centro`;
    window.localStorage.setItem(key, JSON.stringify({ producto: 2 }));
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue({ ok: true, json: async () => ({ orders: [] }) }),
    );
    const { container } = render(
      <Purchases
        publicCode={code}
        branchId="centro"
        header={{ merchantName: "Café", branch, branches: [branch] }}
      />,
    );
    const desktopNav = container.querySelector(
      'nav[aria-label="Navegación de compras"]',
    ) as HTMLElement;
    const desktopMenu = within(desktopNav).getByRole("link", { name: "Menú" });
    const desktopPurchases = within(desktopNav).getByRole("link", {
      name: "Mis compras",
    });
    const desktopCart = within(desktopNav).getByRole("link", {
      name: "Tu pedido (2)",
    });
    expect(
      desktopMenu.compareDocumentPosition(desktopPurchases) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      desktopPurchases.compareDocumentPosition(desktopCart) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Abrir menú" }));
    const nav = container.querySelector("#compras-navegacion") as HTMLElement;
    const menu = within(nav).getByRole("link", { name: "Menú" });
    const purchases = within(nav).getByRole("link", { name: "Mis compras" });
    const cart = within(nav).getByRole("link", { name: "Tu pedido (2)" });
    expect(menu).toHaveAttribute("href", `/m/${code}?sucursal=centro`);
    expect(cart).toHaveAttribute(
      "href",
      `/m/${code}?sucursal=centro&vista=pedido`,
    );
    expect(
      menu.compareDocumentPosition(purchases) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      purchases.compareDocumentPosition(cart) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(window.localStorage.getItem(key)).toBe(
      JSON.stringify({ producto: 2 }),
    );
  });

  it("muestra una salida al menú cuando no hay compras en el navegador", async () => {
    window.localStorage.removeItem(storageKey);
    render(<Purchases publicCode={code} branchId="centro" />);
    expect(
      await screen.findByText(
        "Aún no hay compras guardadas en este navegador.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ir al menú" })).toHaveAttribute(
      "href",
      `/m/${code}?sucursal=centro`,
    );
  });

  it("anuncia la carga mientras espera el historial", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => {})),
    );
    render(<Purchases publicCode={code} />);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Cargando tus compras",
    );
    expect(
      screen.queryByText("Aún no hay compras guardadas en este navegador."),
    ).not.toBeInTheDocument();
  });

  it("muestra un marcador neutro si una foto deja de estar disponible", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        json: async () => ({
          orders: [
            {
              ...purchase(tokens[0]),
              lines: [{ name: "Café", quantity: 2, photoUrl: "/foto" }],
            },
          ],
        }),
      })),
    );
    const { container } = render(<Purchases publicCode={code} />);
    await waitFor(() =>
      expect(container.querySelector('img[src="/foto"]')).toBeInTheDocument(),
    );
    const photo = container.querySelector(
      'img[src="/foto"]',
    ) as HTMLImageElement;
    fireEvent.error(photo);
    expect(screen.getAllByText("Sin foto").length).toBeGreaterThan(0);
  });

  it("muestra más de ocho compras mediante lotes y las ordena por fecha", async () => {
    const sizes: number[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, options: RequestInit) => {
        const batch = (JSON.parse(String(options.body)) as { tokens: string[] })
          .tokens;
        sizes.push(batch.length);
        return {
          ok: true,
          json: async () => ({ orders: batch.map(purchase) }),
        };
      }),
    );
    render(<Purchases publicCode={code} branchId="centro" />);
    expect(await screen.findByText("10 pedidos")).toBeInTheDocument();
    expect(sizes).toEqual([8, 2]);
    const links = screen
      .getAllByRole("link")
      .filter((link) => link.getAttribute("href")?.startsWith("/pedido/"));
    expect(links).toHaveLength(10);
    expect(links[0]).toHaveTextContent("Producto 9");
    expect(links[0]).toHaveAttribute(
      "href",
      expect.stringContaining("desde=compras&sucursal=centro"),
    );
  });

  it("conserva los identificadores cuando falla la consulta y permite reintentar", async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error("sin conexión"))
      .mockImplementation(async (_url: string, options: RequestInit) => {
        const batch = (JSON.parse(String(options.body)) as { tokens: string[] })
          .tokens;
        return {
          ok: true,
          json: async () => ({ orders: batch.map(purchase) }),
        };
      });
    vi.stubGlobal("fetch", fetchMock);
    render(<Purchases publicCode={code} />);
    expect(
      await screen.findByText("No pudimos cargar tus compras."),
    ).toBeInTheDocument();
    expect(
      JSON.parse(window.localStorage.getItem(storageKey) ?? "[]"),
    ).toHaveLength(10);
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText("10 pedidos")).toBeInTheDocument();
  });
});
