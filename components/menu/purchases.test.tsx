import { fireEvent, render, screen } from "@testing-library/react";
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
