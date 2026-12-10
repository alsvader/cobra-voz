import { z } from "zod";
import { getDb } from "@/adapters/db/client";
import { withMerchantApi } from "@/modules/identity/api";
import { advanceKitchenOrder } from "@/modules/menu/kitchen";
import { errorJson, privateJson } from "@/lib/security/responses";

const bodySchema = z.strictObject({
  orderId: z.uuid(),
  step: z.enum(["preparing", "ready", "delivered"]),
});

/** Avanza una comanda de la sucursal activa. No toca el pago. */
export const POST = withMerchantApi(
  async (request, { merchantId, branchId }) => {
    const json: unknown = await request.json().catch(() => undefined);
    const parsed = bodySchema.safeParse(json);
    if (!parsed.success) {
      return errorJson(400, "invalid_request", "Solicitud no válida.");
    }
    const result = await advanceKitchenOrder(getDb(), {
      merchantId,
      branchId,
      orderId: parsed.data.orderId,
      step: parsed.data.step,
    });
    if (!result.ok) {
      return errorJson(409, "conflict", "Esa comanda ya no está en esa etapa.");
    }
    return privateJson({ fulfillment: result.fulfillment });
  },
);
