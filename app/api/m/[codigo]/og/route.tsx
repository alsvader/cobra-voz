import { getDb } from "@/adapters/db/client";
import { getPublicMenuShareData } from "@/modules/menu/share";
import { renderMenuShareImage } from "@/modules/menu/share-image";
import { errorJson } from "@/lib/security/responses";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ codigo: string }> },
) {
  const { codigo } = await params;
  const data = await getPublicMenuShareData(getDb(), codigo);
  if (data.kind !== "published")
    return errorJson(404, "not_found", "Imagen no publicada.");
  return renderMenuShareImage(data);
}
