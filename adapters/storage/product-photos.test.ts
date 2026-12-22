import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/adapters/auth/admin", () => ({ readSignupAuthConfig: vi.fn() }));

import { readSignupAuthConfig } from "@/adapters/auth/admin";
import { acceptedPhoto, uploadProductPhoto } from "./product-photos";

const PNG_BYTES = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);
const CONFIG = {
  supabaseUrl: "https://storage.test",
  secretKey: "sb_secret_x",
};

describe("validación de foto en servidor", () => {
  it("rechaza un archivo que declara ser PNG pero no tiene esa firma", async () => {
    const result = await uploadProductPhoto({
      objectKey: "fixture/producto",
      bytes: new TextEncoder().encode("no es una imagen"),
      contentType: "image/png",
    });
    expect(result).toEqual({ ok: false, error: "rejected" });
  });

  it("aplica el límite de cuatro millones de bytes", () => {
    expect(acceptedPhoto({ type: "image/png", size: 4_000_000 })).toBeNull();
    expect(acceptedPhoto({ type: "image/png", size: 4_000_001 })).toBe(
      "rejected",
    );
  });
});

describe("errores de almacenamiento", () => {
  it("devuelve unavailable sin configuración de almacenamiento", async () => {
    vi.mocked(readSignupAuthConfig).mockReturnValue(null);
    const result = await uploadProductPhoto({
      objectKey: "m/p",
      bytes: PNG_BYTES,
    });
    expect(result).toEqual({ ok: false, error: "unavailable" });
  });

  it("devuelve unavailable cuando el almacenamiento responde con error", async () => {
    vi.mocked(readSignupAuthConfig).mockReturnValue(CONFIG);
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(new Response(null, { status: 409 }))
        .mockResolvedValueOnce(new Response(null, { status: 500 })),
    );
    const result = await uploadProductPhoto({
      objectKey: "m/p",
      bytes: PNG_BYTES,
    });
    expect(result).toEqual({ ok: false, error: "unavailable" });
    vi.unstubAllGlobals();
  });

  it("devuelve unavailable cuando la red falla", async () => {
    vi.mocked(readSignupAuthConfig).mockReturnValue(CONFIG);
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("sin conexión")),
    );
    const result = await uploadProductPhoto({
      objectKey: "m/p",
      bytes: PNG_BYTES,
    });
    expect(result).toEqual({ ok: false, error: "unavailable" });
    vi.unstubAllGlobals();
  });
});
