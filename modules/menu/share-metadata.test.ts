import { describe, expect, it, vi } from "vitest";
import { menuShareMetadata } from "./share-metadata";

vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://cobravoz.example");
const code = "a".repeat(32);

describe("metadatos del menú público", () => {
  it("identifica el catálogo y usa URLs públicas sin claves privadas", () => {
    const result = menuShareMetadata(code, {
      kind: "published",
      name: "Café & Pan",
      catalogKind: "catalog",
      logoKey: "secret/logo",
      bannerKey: null,
    });
    expect(result.title).toBe("Catálogo de Café & Pan");
    expect(result.description).toContain("catálogo de Café & Pan");
    expect(result.openGraph).toMatchObject({
      title: "Catálogo de Café & Pan",
      url: `https://cobravoz.example/m/${code}`,
      images: [
        {
          url: `https://cobravoz.example/api/m/${code}/og?v=2`,
          width: 1200,
          height: 630,
        },
      ],
    });
    expect(result.twitter).toMatchObject({
      card: "summary_large_image",
      images: [{ url: `https://cobravoz.example/api/m/${code}/og?v=2` }],
    });
    expect(JSON.stringify(result)).not.toContain("secret/logo");
    expect(result.robots).toEqual({ index: false, follow: false });
  });
  it("publica el slug canónico y mantiene la imagen con el código estable", () => {
    const result = menuShareMetadata(
      "cafe-central",
      {
        kind: "published",
        name: "Café Central",
        catalogKind: "menu",
        logoKey: null,
        bannerKey: null,
      },
      code,
    );
    expect(result.alternates).toMatchObject({
      canonical: "https://cobravoz.example/m/cafe-central",
    });
    expect(result.openGraph).toMatchObject({
      url: "https://cobravoz.example/m/cafe-central",
      images: [{ url: `https://cobravoz.example/api/m/${code}/og?v=2` }],
    });
  });
  it("usa una imagen y texto neutrales para menús no disponibles", () => {
    for (const kind of ["missing", "unavailable"] as const) {
      const result = menuShareMetadata(code, { kind });
      expect(result.title).toBe("Menú no disponible");
      expect(result.openGraph).toMatchObject({
        images: [{ url: "https://cobravoz.example/api/m/og-unavailable?v=2" }],
      });
    }
  });
});
