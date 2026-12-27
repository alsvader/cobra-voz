import { and, eq, isNull } from "drizzle-orm";
import { getDb } from "@/adapters/db/client";
import { merchants } from "@/adapters/db/schema";
import { readProductPhoto } from "@/adapters/storage/product-photos";
import { getPublicMenu } from "@/modules/menu/service";
import { PRIVATE_CACHE_CONTROL, errorJson } from "@/lib/security/responses";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ codigo: string; tipo: string }> },
) {
  const { codigo, tipo } = await params;
  if (tipo !== "logo" && tipo !== "banner")
    return errorJson(404, "not_found", "Imagen no encontrada.");
  const db = getDb();
  const menu = await getPublicMenu(db, codigo);
  if (menu.kind === "missing" || menu.kind === "unavailable")
    return errorJson(404, "not_found", "Imagen no publicada.");
  const [merchant] = await db
    .select({ logo: merchants.menuLogoKey, banner: merchants.menuBannerKey })
    .from(merchants)
    .where(and(eq(merchants.publicCode, codigo), isNull(merchants.disabledAt)));
  const key = tipo === "logo" ? merchant?.logo : merchant?.banner;
  const photo = key ? await readProductPhoto(key) : null;
  return photo
    ? new Response(Buffer.from(photo.bytes), {
        headers: {
          "Content-Type": photo.contentType,
          "Cache-Control": PRIVATE_CACHE_CONTROL,
        },
      })
    : errorJson(404, "not_found", "Imagen no encontrada.");
}
