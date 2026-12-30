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
async function pixel(buffer: Buffer, x: number, y: number) {
  const { data: pixels, info } = await sharp(buffer)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return [
    ...pixels.subarray((y * info.width + x) * 3, (y * info.width + x) * 3 + 3),
  ];
}

describe("imagen social del menú", () => {
  beforeEach(() => vi.mocked(readProductPhoto).mockReset());
  it("usa la imagen predeterminada si falta o está corrupto el branding", async () => {
    vi.mocked(readProductPhoto).mockResolvedValue(null);
    const missing = await render();
    vi.mocked(readProductPhoto).mockResolvedValue({
      bytes: new Uint8Array([1, 2, 3]),
      contentType: "image/png",
    });
    expect((await render()).equals(missing)).toBe(true);
  });
  it("muestra la portada completa sin taparla con texto ni logotipo", async () => {
    const banner = await png("#ff0000");
    vi.mocked(readProductPhoto).mockResolvedValue({
      bytes: banner,
      contentType: "image/png",
    });
    const image = await render();
    for (const [x, y] of [
      [300, 20],
      [600, 315],
      [900, 610],
    ]) {
      expect(await pixel(image, x, y)).toEqual([255, 0, 0]);
    }
    expect(vi.mocked(readProductPhoto).mock.calls.map(([key]) => key)).toEqual([
      "banner",
    ]);
    expect(await pixel(image, 10, 315)).toEqual([246, 248, 245]);
  });
  it("incluye el logotipo en la imagen predeterminada cuando no hay portada", async () => {
    const logo = await png("#0000ff");
    vi.mocked(readProductPhoto).mockImplementation(async (key) =>
      key === "logo" ? { bytes: logo, contentType: "image/png" } : null,
    );
    const withLogo = await render();
    vi.mocked(readProductPhoto).mockResolvedValue(null);
    expect(withLogo.equals(await render())).toBe(false);
  });
});
