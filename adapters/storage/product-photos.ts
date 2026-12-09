import "server-only";
import { readSignupAuthConfig } from "@/adapters/auth/admin";

const BUCKET = "product-photos";
const MAX_BYTES = 1_500_000;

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
  if (!ALLOWED.has(file.type) || file.size <= 0 || file.size > MAX_BYTES) {
    return "rejected";
  }
  return null;
}

/** Sube la foto del producto. La clave la decide el catálogo, no el archivo. */
export async function uploadProductPhoto(input: {
  objectKey: string;
  bytes: Uint8Array;
  contentType: string;
}): Promise<{ ok: true } | { ok: false; error: PhotoError }> {
  const rejected = acceptedPhoto({
    type: input.contentType,
    size: input.bytes.byteLength,
  });
  if (rejected) return { ok: false, error: rejected };
  const config = readSignupAuthConfig();
  if (!config) return { ok: false, error: "unavailable" };

  try {
    const response = await fetch(
      objectUrl(config.supabaseUrl, input.objectKey),
      {
        method: "POST",
        headers: {
          ...storageHeaders(config.secretKey, input.contentType),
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
