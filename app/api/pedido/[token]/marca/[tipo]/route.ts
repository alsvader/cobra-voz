import { and, eq, inArray, isNull } from "drizzle-orm";
import { getDb } from "@/adapters/db/client";
import { merchants, saleOrders } from "@/adapters/db/schema";
import { readProductPhoto } from "@/adapters/storage/product-photos";
import { PRIVATE_CACHE_CONTROL, errorJson } from "@/lib/security/responses";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string; tipo: string }> },
) {
  const { token, tipo } = await params;
  if (!/^[0-9a-f]{32}$/.test(token) || (tipo !== "logo" && tipo !== "banner"))
    return errorJson(404, "not_found", "Imagen no encontrada.");
  const [row] = await getDb()
    .select({ logo: merchants.menuLogoKey, banner: merchants.menuBannerKey })
    .from(saleOrders)
    .innerJoin(merchants, eq(merchants.id, saleOrders.merchantId))
    .where(
      and(
        eq(saleOrders.publicAccessToken, token),
        inArray(saleOrders.origin, ["menu", "comanda_caja"]),
        isNull(merchants.disabledAt),
      ),
    )
    .limit(1);
  const key = tipo === "logo" ? row?.logo : row?.banner;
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
