import type { Metadata } from "next";
import { appOrigin, SITE_NAME } from "@/lib/share-metadata";
import type { MenuShareData } from "./share";

export function menuShareMetadata(
  code: string,
  data: MenuShareData,
  publicCode = code,
): Metadata {
  const published = data.kind === "published";
  const noun =
    published && data.catalogKind === "catalog" ? "Catálogo" : "Menú";
  const title = published ? `${noun} de ${data.name}` : "Menú no disponible";
  const description = published
    ? `Consulta el ${noun.toLowerCase()} de ${data.name} en línea.`
    : "Este menú no está disponible en este momento.";
  const base = appOrigin().replace(/\/$/, "");
  const url = `${base}/m/${encodeURIComponent(code)}`;
  const image = published
    ? `${base}/api/m/${encodeURIComponent(publicCode)}/og?v=2`
    : `${base}/api/m/og-unavailable?v=2`;
  const alt = published
    ? `${noun} digital de ${data.name}`
    : "Menú no disponible";
  return {
    title,
    description,
    robots: { index: false, follow: false },
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      locale: "es_MX",
      siteName: SITE_NAME,
      title,
      description,
      url,
      images: [
        { url: image, width: 1200, height: 630, type: "image/png", alt },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [{ url: image, alt }],
    },
  };
}
