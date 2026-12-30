/* eslint-disable @next/next/no-img-element -- ImageResponse requiere imágenes HTML. */
import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { readProductPhoto } from "@/adapters/storage/product-photos";
import { PRIVATE_CACHE_CONTROL } from "@/lib/security/responses";
import type { MenuShareData } from "./share";

async function imageData(key: string | null, width: number, height: number) {
  if (!key) return null;
  try {
    const photo = await readProductPhoto(key);
    if (!photo) return null;
    return await sharp(photo.bytes, {
      limitInputPixels: 20_000_000,
      failOn: "error",
    })
      .rotate()
      .resize(width, height, { fit: "contain", background: "#f6f8f5" })
      .png()
      .toBuffer();
  } catch {
    return null;
  }
}

export async function renderMenuShareImage(data: MenuShareData) {
  const published = data.kind === "published";
  const banner = await imageData(published ? data.bannerKey : null, 1200, 630);
  // La portada es la imagen principal: nunca se tapa con texto ni con el logo.
  if (banner) {
    return new Response(new Uint8Array(banner), {
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": PRIVATE_CACHE_CONTROL,
      },
    });
  }

  const [font, background, logo] = await Promise.all([
    readFile(join(process.cwd(), "brand/fonts/DMSans-Bold.woff")),
    readFile(join(process.cwd(), "public/brand/social/menu-default.jpg")),
    imageData(published ? data.logoKey : null, 180, 130),
  ]);
  const name = published
    ? Array.from(data.name).slice(0, 80).join("")
    : "Menú no disponible";
  const noun =
    published && data.catalogKind === "catalog"
      ? "Catálogo digital"
      : "Menú digital";
  const backgroundSrc = `data:image/jpeg;base64,${background.toString("base64")}`;
  const logoSrc = logo
    ? `data:image/png;base64,${logo.toString("base64")}`
    : null;
  return new ImageResponse(
    <div
      style={{
        width: 1200,
        height: 630,
        display: "flex",
        position: "relative",
        overflow: "hidden",
        fontFamily: "DM Sans",
        color: "#172d32",
      }}
    >
      <img
        src={backgroundSrc}
        alt=""
        width={1200}
        height={630}
        style={{ position: "absolute", inset: 0 }}
      />
      <div
        style={{
          position: "absolute",
          left: 100,
          right: 100,
          top: 138,
          bottom: 120,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
        }}
      >
        {logoSrc && (
          <img
            src={logoSrc}
            alt=""
            width={180}
            height={130}
            style={{ objectFit: "contain", marginBottom: 12 }}
          />
        )}
        <div
          style={{
            display: "flex",
            color: "#08796f",
            fontSize: 26,
            marginBottom: 16,
          }}
        >
          {published ? noun : "CobraVoz"}
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            fontSize: name.length > 45 ? 45 : 62,
            lineHeight: 1.1,
            maxHeight: 200,
            overflow: "hidden",
            overflowWrap: "break-word",
          }}
        >
          {name}
        </div>
        <div
          style={{
            display: "flex",
            color: "#506369",
            fontSize: 23,
            marginTop: 20,
          }}
        >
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
