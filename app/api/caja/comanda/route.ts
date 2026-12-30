import { z } from "zod";
import { getDb } from "@/adapters/db/client";
import { idempotencyKeySchema } from "@/modules/charges/schemas";
import { withMerchantApi } from "@/modules/identity/api";
import { createRegisterOrder } from "@/modules/register/order";
import { errorJson, privateJson } from "@/lib/security/responses";

const bodySchema = z.strictObject({
  branchId: z.uuid(),
  idempotencyKey: idempotencyKeySchema,
  lines: z
    .array(
      z.strictObject({
        productId: z.uuid(),
        quantity: z.number().int().positive().max(99),
        unitPriceCents: z.number().int().positive(),
      }),
    )
    .min(1)
    .max(40),
  customerName: z.string().trim().min(1).max(100),
  whatsapp: z.string().max(30).optional(),
  expectedDeliveryFeeCents: z.number().int().min(0),
  deliveryMethod: z.enum(["pickup", "delivery"]),
  deliveryAddress: z.string().max(500).optional(),
});

export const POST = withMerchantApi(
  async (request, { merchantId, branchId }) => {
    const parsed = bodySchema.safeParse(
      await request.json().catch(() => undefined),
    );
    if (!parsed.success)
      return errorJson(
        400,
        "invalid_request",
        "Revisa los datos de la comanda.",
      );
    if (parsed.data.branchId !== branchId)
      return errorJson(
        409,
        "branch_changed",
        "La sucursal activa cambió. Vuelve a armar la comanda.",
      );
    const result = await createRegisterOrder(getDb(), {
      ...parsed.data,
      merchantId,
      branchId,
    });
    if (!result.ok)
      return errorJson(
        result.error === "stale" || result.error === "idempotency_conflict"
          ? 409
          : 400,
        result.error,
        result.error === "stale"
          ? "Los precios o existencias cambiaron. Actualiza la página y revisa el carrito."
          : "No pudimos crear la comanda. Revisa los datos.",
      );
    return privateJson(
      { id: result.id, replayed: result.replayed },
      { status: result.replayed ? 200 : 201 },
    );
  },
);
