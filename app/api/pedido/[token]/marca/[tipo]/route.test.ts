import { beforeEach, describe, expect, it, vi } from "vitest";

const mock = vi.hoisted(() => ({
  getDb: vi.fn(),
  read: vi.fn(),
  limit: vi.fn(),
}));
vi.mock("@/adapters/db/client", () => ({ getDb: mock.getDb }));
vi.mock("@/adapters/storage/product-photos", () => ({
  readProductPhoto: mock.read,
}));
import { GET } from "./route";

const request = new Request("http://localhost/api/pedido/marca");
const params = (token: string, tipo: string) => ({
  params: Promise.resolve({ token, tipo }),
});

describe("imágenes de marca del seguimiento", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    const query = {
      from: vi.fn(),
      innerJoin: vi.fn(),
      where: vi.fn(),
      limit: mock.limit,
    };
    query.from.mockReturnValue(query);
    query.innerJoin.mockReturnValue(query);
    query.where.mockReturnValue(query);
    mock.getDb.mockReturnValue({ select: vi.fn().mockReturnValue(query) });
    mock.limit.mockResolvedValue([]);
  });
  it("rechaza tokens o tipos inválidos antes de consultar la base", async () => {
    expect((await GET(request, params("no-valido", "logo"))).status).toBe(404);
    expect((await GET(request, params("a".repeat(32), "otro"))).status).toBe(
      404,
    );
    expect(mock.getDb).not.toHaveBeenCalled();
  });
  it("no busca ni devuelve imágenes si el pedido no existe", async () => {
    expect((await GET(request, params("a".repeat(32), "banner"))).status).toBe(
      404,
    );
    expect(mock.read).not.toHaveBeenCalled();
  });
  it("devuelve únicamente la imagen asociada al pedido y evita el caché compartido", async () => {
    mock.limit.mockResolvedValue([
      { logo: "merchant/logo", banner: "merchant/banner" },
    ]);
    mock.read.mockResolvedValue({
      bytes: new Uint8Array([1, 2]),
      contentType: "image/png",
    });
    const response = await GET(request, params("a".repeat(32), "logo"));
    expect(mock.read).toHaveBeenCalledWith("merchant/logo");
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("image/png");
    expect(response.headers.get("Cache-Control")).toMatch(/private|no-store/);
  });
});
