import { eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { getDb } from "@/adapters/db/client";
import { merchants } from "@/adapters/db/schema";
import {
  readProductPhoto,
  uploadProductPhoto,
} from "@/adapters/storage/product-photos";
import { withMerchantApi } from "@/modules/identity/api";
import { errorJson } from "@/lib/security/responses";

type Context = { params: Promise<{ tipo: string }> };
const column = (tipo: string) =>
  tipo === "logo" ? "menuLogoKey" : tipo === "banner" ? "menuBannerKey" : null;

export const GET = withMerchantApi<Context>(
  async (_request, { merchantId }, { params }) => {
    const field = column((await params).tipo);
    if (!field) return errorJson(404, "not_found", "Imagen no encontrada.");
    const [merchant] = await getDb()
      .select({ logo: merchants.menuLogoKey, banner: merchants.menuBannerKey })
      .from(merchants)
      .where(eq(merchants.id, merchantId));
    const key = field === "menuLogoKey" ? merchant?.logo : merchant?.banner;
    const photo = key ? await readProductPhoto(key) : null;
    return photo
      ? new Response(Buffer.from(photo.bytes), {
          headers: { "Content-Type": photo.contentType },
        })
      : errorJson(404, "not_found", "Imagen no encontrada.");
  },
);
export const POST = withMerchantApi<Context>(
  async (request, { merchantId }, { params }) => {
    const field = column((await params).tipo);
    if (!field) return errorJson(404, "not_found", "Imagen no encontrada.");
    const length = Number(request.headers.get("content-length") ?? 0);
    if (length > 4_100_000)
      return errorJson(413, "rejected", "La imagen debe pesar menos de 4 MB.");
    const form = await request.formData().catch(() => null);
    const file = form?.get("photo");
    if (!(file instanceof File) || !file.size || file.size > 4_000_000)
      return errorJson(
        400,
        "rejected",
        "Elige una imagen JPG, PNG o WebP de hasta 4 MB.",
      );
    const key = `${merchantId}/branding/${field}/${randomUUID()}`;
    const result = await uploadProductPhoto({
      objectKey: key,
      bytes: new Uint8Array(await file.arrayBuffer()),
    });
    if (!result.ok)
      return errorJson(
        400,
        result.error,
        "No se pudo guardar la imagen. Comprueba el formato e inténtalo de nuevo.",
      );
    await getDb()
      .update(merchants)
      .set({ [field]: key })
      .where(eq(merchants.id, merchantId));
    return Response.json({ ok: true });
  },
);
export const DELETE = withMerchantApi<Context>(
  async (_request, { merchantId }, { params }) => {
    const field = column((await params).tipo);
    if (!field) return errorJson(404, "not_found", "Imagen no encontrada.");
    await getDb()
      .update(merchants)
      .set({ [field]: null })
      .where(eq(merchants.id, merchantId));
    return Response.json({ ok: true });
  },
);
