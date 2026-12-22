import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/adapters/auth/admin", () => ({ readSignupAuthConfig: vi.fn() }));

import { acceptedPhoto, uploadProductPhoto } from "./product-photos";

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
