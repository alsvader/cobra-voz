import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mock = vi.hoisted(() => ({
  pay: vi.fn(),
  step: vi.fn(),
  adapter: vi.fn(),
  db: vi.fn(),
}));
vi.mock("@/adapters/db/client", () => ({ getDb: mock.db }));
vi.mock("@/adapters/pey", () => ({ getPeyAdapter: mock.adapter }));
vi.mock("@/modules/menu/local-payment", () => ({
  simulateLocalMenuPayment: mock.pay,
  simulateLocalMenuStep: mock.step,
}));
import { POST } from "./route";

const token = "a".repeat(32);
const params = { params: Promise.resolve({ token }) };
function request(
  host = "localhost:3101",
  origin = "http://localhost:3101",
  action = "pay",
) {
  return new Request(`http://localhost:3101/api/pedido/${token}/simulador`, {
    method: "POST",
    headers: { host, origin, "content-type": "application/json" },
    body: JSON.stringify({ action }),
  });
}

describe("simulador de pedido local", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_APP_ENV", "local");
    vi.stubEnv("VERCEL_ENV", "");
    vi.stubEnv("DATABASE_URL", "postgres://user:pass@127.0.0.1:54322/local");
    mock.adapter.mockReturnValue({ kind: "mock" });
    mock.db.mockReturnValue("local-db");
    mock.pay.mockResolvedValue(true);
    mock.step.mockResolvedValue(true);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });
  it("solo acepta mutaciones del mismo origen en el host local", async () => {
    expect((await POST(request(), params)).status).toBe(200);
    expect(mock.pay).toHaveBeenCalledWith("local-db", token);
    expect(
      (await POST(request("example.com", "http://example.com"), params)).status,
    ).toBe(404);
    expect(
      (await POST(request("localhost:3101", "http://example.com"), params))
        .status,
    ).toBe(403);
    expect(mock.pay).toHaveBeenCalledTimes(1);
  });
  it("bloquea producción, base remota y adaptador real", async () => {
    vi.stubEnv("VERCEL_ENV", "production");
    expect((await POST(request(), params)).status).toBe(404);
    vi.stubEnv("VERCEL_ENV", "");
    vi.stubEnv("DATABASE_URL", "postgres://user:pass@remote.example/db");
    expect((await POST(request(), params)).status).toBe(404);
    vi.stubEnv("DATABASE_URL", "postgres://user:pass@localhost/db");
    mock.adapter.mockReturnValue({ kind: "real" });
    expect((await POST(request(), params)).status).toBe(404);
    expect(mock.pay).not.toHaveBeenCalled();
  });
  it("rechaza acciones desconocidas y solo delega pasos admitidos", async () => {
    expect(
      (
        await POST(
          request("localhost:3101", "http://localhost:3101", "arbitrary"),
          params,
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await POST(
          request("localhost:3101", "http://localhost:3101", "ready"),
          params,
        )
      ).status,
    ).toBe(200);
    expect(mock.step).toHaveBeenCalledWith("local-db", token, "ready");
  });
});
