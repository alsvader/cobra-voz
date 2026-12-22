import "server-only";
import { readSignupAuthConfig } from "@/adapters/auth/admin";
import {
  PRODUCT_PHOTO_MAX_BYTES,
  sniffImageType,
} from "@/modules/catalog/photo";

const BUCKET = "product-photos";

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp"]);

export type PhotoError = "unavailable" | "rejected";

function storageHeaders(
  secretKey: string,
  contentType?: string,
): Record<string, string> {
  const headers: Record<string, string> = { apikey: secretKey };
  if (
    !secretKey.startsWith("sb_secret_") &&
    !secretKey.startsWith("sb_publishable_")
  ) {
    headers.Authorization = `Bearer ${secretKey}`;
  }
  if (contentType) headers["Content-Type"] = contentType;
  return headers;
}

function objectUrl(supabaseUrl: string, objectKey: string): string {
  const encoded = objectKey
    .split("/")
    .map((part) => encodeURIComponent(part))
    .join("/");
  return `${supabaseUrl}/storage/v1/object/${BUCKET}/${encoded}`;
}

export function acceptedPhoto(file: {
  type: string;
  size: number;
}): PhotoError | null {
  if (file.size <= 0 || file.size > PRODUCT_PHOTO_MAX_BYTES) return "rejected";
  if (!ALLOWED.has(file.type)) return "rejected";
  return null;
}

async function ensureBucket(config: {
  supabaseUrl: string;
  secretKey: string;
}): Promise<void> {
  await fetch(`${config.supabaseUrl}/storage/v1/bucket`, {
    method: "POST",
    headers: storageHeaders(config.secretKey, "application/json"),
    body: JSON.stringify({ id: BUCKET, name: BUCKET, public: false }),
  }).catch(() => undefined);
}

/** Sube la foto del producto. La clave la decide el catálogo, no el archivo. */
export async function uploadProductPhoto(input: {
  objectKey: string;
  bytes: Uint8Array;
  /** Compatibilidad con llamadas existentes; el tipo se determina por el contenido. */
  contentType?: string;
}): Promise<{ ok: true } | { ok: false; error: PhotoError }> {
  const sniffed = sniffImageType(input.bytes);
  const contentType = sniffed;
  if (!contentType) return { ok: false, error: "rejected" };
  const rejected = acceptedPhoto({
    type: contentType,
    size: input.bytes.byteLength,
  });
  if (rejected) return { ok: false, error: rejected };
  const config = readSignupAuthConfig();
  if (!config) return { ok: false, error: "unavailable" };

  try {
    await ensureBucket(config);
    const response = await fetch(
      objectUrl(config.supabaseUrl, input.objectKey),
      {
        method: "POST",
        headers: {
          ...storageHeaders(config.secretKey, contentType),
          "x-upsert": "true",
        },
        body: new Uint8Array(input.bytes),
      },
    );
    if (!response.ok) return { ok: false, error: "unavailable" };
    return { ok: true };
  } catch {
    return { ok: false, error: "unavailable" };
  }
}

export async function readProductPhoto(
  objectKey: string,
): Promise<{ bytes: Uint8Array; contentType: string } | null> {
  const config = readSignupAuthConfig();
  if (!config) return null;
  try {
    const response = await fetch(objectUrl(config.supabaseUrl, objectKey), {
      headers: storageHeaders(config.secretKey),
    });
    if (!response.ok) return null;
    const bytes = new Uint8Array(await response.arrayBuffer());
    const contentType = response.headers.get("content-type") ?? "image/jpeg";
    return { bytes, contentType };
  } catch {
    return null;
  }
}
