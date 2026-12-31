import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ track: vi.fn(), db: vi.fn() }));
vi.mock("@/adapters/db/client", () => ({ getDb: mocks.db }));
vi.mock("@/modules/menu/tracking", () => ({ getTrackedOrder: mocks.track }));
import { POST } from "./route";
const code = "a".repeat(32),
  token = "b".repeat(32),
  other = "c".repeat(32);
function request(tokens: unknown) {
  return new Request("http://localhost/api/m/code/compras", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ tokens }),
  });
}
function tracked(t: string, merchant: string) {
  return {
    accessToken: t,
    publicCode: merchant,
    menuPath: `/m/${merchant}?sucursal=branch`,
    merchantName: "Comercio",
    reference: "CV-123",
    createdAt: "2026-12-25T12:00:00.000Z",
    totalCents: 1000,
    lines: [
      {
        name: "Café",
        quantity: 1,
        photoUrl: null,
        unitPriceCents: 1000,
        lineTotalCents: 1000,
      },
    ],
    businessWhatsapp: "secret",
  };
}
describe("compras públicas", () => {
  beforeEach(() => {
    mocks.track.mockReset();
    mocks.db.mockReturnValue({});
  });
  it("devuelve solo compras del negocio y únicamente los datos de la lista", async () => {
    mocks.track.mockImplementation(async (_db, t) =>
      t === token ? tracked(token, code) : tracked(other, "d".repeat(32)),
    );
    const response = await POST(request([token, other, token]), {
      params: Promise.resolve({ codigo: code }),
    });
    const body = await response.json();
    expect(body.orders).toHaveLength(1);
    expect(body.orders[0]).toMatchObject({
      token,
      merchantName: "Comercio",
      lines: [{ name: "Café", quantity: 1 }],
    });
    expect(JSON.stringify(body)).not.toContain("secret");
    expect(mocks.track).toHaveBeenCalledTimes(2);
    expect(response.headers.get("cache-control")).toContain("no-store");
  });
  it("rechaza tokens inválidos o más de ocho", async () => {
    expect(
      (
        await POST(request(["bad"]), {
          params: Promise.resolve({ codigo: code }),
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await POST(request(Array(9).fill(token)), {
          params: Promise.resolve({ codigo: code }),
        })
      ).status,
    ).toBe(400);
    expect(mocks.track).not.toHaveBeenCalled();
  });
});
