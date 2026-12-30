// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import sharp from "sharp";
vi.mock("server-only", () => ({}));
vi.mock("@/adapters/storage/product-photos", () => ({
  readProductPhoto: vi.fn(),
}));
import { readProductPhoto } from "@/adapters/storage/product-photos";
import { renderMenuShareImage } from "./share-image";

const data = {
  kind: "published" as const,
  name: "Café del centro",
  catalogKind: "menu" as const,
  logoKey: "logo",
  bannerKey: "banner",
};

async function png(color: string) {
  return sharp({
    create: { width: 32, height: 32, channels: 3, background: color },
  })
    .png()
    .toBuffer();
}

async function render() {
  const response = await renderMenuShareImage(data);
  expect(response.headers.get("cache-control")).toContain("no-store");
  const buffer = Buffer.from(await response.arrayBuffer());
  expect(await sharp(buffer).metadata()).toMatchObject({
    format: "png",
    width: 1200,
    height: 630,
  });
  return buffer;
}

describe("imagen social del menú", () => {
  beforeEach(() => vi.mocked(readProductPhoto).mockReset());

  it("genera una imagen cuando falta o no se puede leer el branding", async () => {
    vi.mocked(readProductPhoto).mockResolvedValue(null);
    const missing = await render();
    vi.mocked(readProductPhoto).mockResolvedValue({
      bytes: new Uint8Array([1, 2, 3]),
      contentType: "image/png",
    });
    const corrupt = await render();
    expect(corrupt.equals(missing)).toBe(true);
  });

  it("incluye la portada y el logotipo del comercio", async () => {
    const banner = await png("#ff0000");
    const logo = await png("#0000ff");
    vi.mocked(readProductPhoto).mockImplementation(async (key) => ({
      bytes: key === "logo" ? logo : banner,
      contentType: "image/png",
    }));
    const branded = await render();
    const { data: pixels, info } = await sharp(branded)
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const pixel = (x: number, y: number) => [
      ...pixels.subarray(
        (y * info.width + x) * 3,
        (y * info.width + x) * 3 + 3,
      ),
    ];
    const background = pixel(10, 10);
    const logoPixel = pixel(960, 170);
    expect(background[0]).toBeGreaterThan(background[1] + 30);
    expect(logoPixel[2]).toBeGreaterThan(logoPixel[0] + 30);
    expect(
      vi
        .mocked(readProductPhoto)
        .mock.calls.map(([key]) => key)
        .sort(),
    ).toEqual(["banner", "logo"]);
  });
});
