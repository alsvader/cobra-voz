import { z } from "zod";
import { getDb } from "@/adapters/db/client";
import { withMerchantApi } from "@/modules/identity/api";
import {
  acceptReviewedMenuOrder,
  advanceKitchenOrder,
  cancelMenuOrder,
} from "@/modules/menu/kitchen";
import { errorJson, privateJson } from "@/lib/security/responses";

const bodySchema = z.strictObject({
  orderId: z.uuid(),
  step: z.enum(["confirmed", "preparing", "ready", "delivered", "cancelled"]),
});

/** Avanza una comanda de la sucursal activa. No toca el pago. */
export const POST = withMerchantApi(
  async (request, { merchantId, branchId }) => {
    const json: unknown = await request.json().catch(() => undefined);
    const parsed = bodySchema.safeParse(json);
    if (!parsed.success) {
      return errorJson(400, "invalid_request", "Solicitud no válida.");
    }
    if (parsed.data.step === "cancelled") {
      const result = await cancelMenuOrder(getDb(), {
        merchantId,
        branchId,
        orderId: parsed.data.orderId,
      });
      if (!result.ok)
        return errorJson(409, "conflict", "El pedido ya no se puede cancelar.");
      return privateJson({ cancelled: true });
    }
    if (parsed.data.step === "confirmed") {
      const result = await acceptReviewedMenuOrder(getDb(), {
        merchantId,
        branchId,
        orderId: parsed.data.orderId,
      });
      if (!result.ok)
        return errorJson(
          409,
          result.error,
          result.error === "stock"
            ? "No hay existencias suficientes."
            : "El pedido ya no está pendiente.",
        );
      return privateJson({ fulfillment: "confirmed" });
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
