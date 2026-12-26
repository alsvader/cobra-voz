import { z } from "zod";
import { getDb } from "@/adapters/db/client";
import { privateJson, errorJson } from "@/lib/security/responses";
import { getTrackedOrder } from "@/modules/menu/tracking";

const schema = z
  .object({ tokens: z.array(z.string().regex(/^[0-9a-f]{32}$/)).max(8) })
  .strict();
/** Solo devuelve los pedidos cuyos enlaces posee el navegador y pertenecen al negocio. */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ codigo: string }> },
) {
  const { codigo } = await params;
  if (!/^[0-9a-f]{32}$/.test(codigo))
    return errorJson(404, "not_found", "No encontrado.");
  const input = schema.safeParse(await request.json().catch(() => null));
  if (!input.success)
    return errorJson(400, "invalid_request", "Solicitud no válida.");
  const orders = await Promise.all(
    [...new Set(input.data.tokens)].map((token) =>
      getTrackedOrder(getDb(), token),
    ),
  );
  return privateJson({
    orders: orders
      .filter(
        (order) => order && order.menuPath.split("?")[0] === `/m/${codigo}`,
      )
      .map((order) => ({
        token: order!.accessToken,
        reference: order!.reference,
        merchantName: order!.merchantName,
        createdAt: order!.createdAt,
        totalCents: order!.totalCents,
        lines: order!.lines.map(({ name, quantity, photoUrl }) => ({
          name,
          quantity,
          photoUrl,
        })),
      })),
  });
}
