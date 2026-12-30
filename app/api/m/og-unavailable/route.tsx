import { renderMenuShareImage } from "@/modules/menu/share-image";

export async function GET() {
  return renderMenuShareImage({ kind: "unavailable" });
}
