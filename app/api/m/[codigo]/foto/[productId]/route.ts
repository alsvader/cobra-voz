import { getDb } from "@/adapters/db/client";
import { readProductPhoto } from "@/adapters/storage/product-photos";
import { publicPhotoKey } from "@/modules/menu/service";
import { PRIVATE_CACHE_CONTROL, errorJson } from "@/lib/security/responses";

type RouteContext = {
  params: Promise<{ codigo: string; productId: string }>;
};

/** Foto de un producto que ya está en un menú publicado. */
export async function GET(_request: Request, { params }: RouteContext) {
  const { codigo, productId } = await params;
  const key = await publicPhotoKey(getDb(), codigo, productId);
  if (!key) {
    return errorJson(404, "not_found", "Esta foto no está publicada.");
  }
  const photo = await readProductPhoto(key);
  if (!photo) {
    return errorJson(404, "not_found", "No encontramos la foto.");
  }
  return new Response(Buffer.from(photo.bytes), {
    headers: {
      "Content-Type": photo.contentType,
      "Cache-Control": PRIVATE_CACHE_CONTROL,
    },
  });
}
