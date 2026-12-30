/* eslint-disable @next/next/no-img-element -- ImageResponse requiere imágenes HTML. */
import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { readProductPhoto } from "@/adapters/storage/product-photos";
import { PRIVATE_CACHE_CONTROL } from "@/lib/security/responses";
import type { MenuShareData } from "./share";

async function imageData(
  key: string | null,
  width: number,
  height: number,
  fit: "cover" | "contain",
) {
  if (!key) return null;
  try {
    const photo = await readProductPhoto(key);
    if (!photo) return null;
    const png = await sharp(photo.bytes, {
      limitInputPixels: 20_000_000,
      failOn: "error",
    })
      .rotate()
      .resize(width, height, { fit, withoutEnlargement: true })
      .png()
      .toBuffer();
    return `data:image/png;base64,${png.toString("base64")}`;
  } catch {
    return null;
  }
}

export async function renderMenuShareImage(data: MenuShareData) {
  const published = data.kind === "published";
  const [font, banner, logo] = await Promise.all([
    readFile(join(process.cwd(), "brand/fonts/DMSans-Bold.woff")),
    imageData(published ? data.bannerKey : null, 1200, 630, "cover"),
    imageData(published ? data.logoKey : null, 250, 150, "contain"),
  ]);
  const name = published
    ? Array.from(data.name).slice(0, 80).join("")
    : "Menú no disponible";
  const noun =
    published && data.catalogKind === "catalog"
      ? "Catálogo digital"
      : "Menú digital";
  return new ImageResponse(
    <div
      style={{
        width: 1200,
        height: 630,
        display: "flex",
        position: "relative",
        backgroundColor: "#e3f1ef",
        color: "#172d32",
        fontFamily: "DM Sans",
        overflow: "hidden",
      }}
    >
      {banner && (
        <img
          src={banner}
          alt=""
          width={1200}
          height={630}
          style={{
            position: "absolute",
            width: 1200,
            height: 630,
            objectFit: "cover",
          }}
        />
      )}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundColor: banner ? "rgba(12, 39, 39, 0.52)" : "transparent",
          display: "flex",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 58,
          right: 58,
          top: 58,
          bottom: 58,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#ffffff",
          borderRadius: 28,
          padding: "42px 50px",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            height: 150,
          }}
        >
          <span style={{ color: "#078c7b", fontSize: 29 }}>
            {published ? noun : "CobraVoz"}
          </span>
          {logo && (
            <img
              src={logo}
              alt=""
              width={250}
              height={150}
              style={{ objectFit: "contain" }}
            />
          )}
        </div>
        <div
          style={{
            display: "flex",
            fontSize: name.length > 45 ? 48 : 68,
            lineHeight: 1.1,
            maxHeight: 245,
            overflow: "hidden",
            overflowWrap: "break-word",
          }}
        >
          {name}
        </div>
        <div style={{ display: "flex", color: "#506369", fontSize: 24 }}>
          {published
            ? "Disponible en CobraVoz"
            : "Vuelve a intentarlo más tarde"}
        </div>
      </div>
    </div>,
    {
      width: 1200,
      height: 630,
      fonts: [
        {
          name: "DM Sans",
          data: font.buffer.slice(
            font.byteOffset,
            font.byteOffset + font.byteLength,
          ) as ArrayBuffer,
          weight: 700,
          style: "normal",
        },
      ],
      headers: { "Cache-Control": PRIVATE_CACHE_CONTROL },
    },
  );
}
