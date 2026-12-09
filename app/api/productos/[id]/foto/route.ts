import { getDb } from "@/adapters/db/client";
import { readProductPhoto } from "@/adapters/storage/product-photos";
import { PRIVATE_CACHE_CONTROL, errorJson } from "@/lib/security/responses";
import { getProduct } from "@/modules/catalog/service";
import { withMerchantApi } from "@/modules/identity/api";

type RouteContext = { params: Promise<{ id: string }> };

/** Foto compartida del producto. El comercio sale de la sesión. */
export const GET = withMerchantApi<RouteContext>(
  async (_request, { merchantId }, { params }) => {
    const { id } = await params;
    const product = await getProduct(getDb(), merchantId, id);
    if (!product?.photoObjectKey) {
      return errorJson(404, "not_found", "Este producto no tiene foto.");
    }
    const photo = await readProductPhoto(product.photoObjectKey);
    if (!photo) {
      return errorJson(404, "not_found", "No encontramos la foto.");
    }
    return new Response(Buffer.from(photo.bytes), {
      headers: {
        "Content-Type": photo.contentType,
        "Cache-Control": PRIVATE_CACHE_CONTROL,
      },
    });
  },
);
