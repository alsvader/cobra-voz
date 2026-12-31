import { z } from "zod";
import { getDb } from "@/adapters/db/client";
import { idempotencyKeySchema } from "@/modules/charges/schemas";
import { withMerchantApi } from "@/modules/identity/api";
import { checkoutCash } from "@/modules/register/cash";
import { errorJson, privateJson } from "@/lib/security/responses";

const schema = z.strictObject({
  branchId: z.uuid(),
  idempotencyKey: idempotencyKeySchema,
  tenderedCents: z.number().int().positive().max(2147483647),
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
});
export const POST = withMerchantApi(
  async (request, { merchantId, branchId, userId }) => {
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success)
      return errorJson(400, "invalid_request", "Revisa los datos del pago.");
    if (parsed.data.branchId !== branchId)
      return errorJson(
        409,
        "branch_changed",
        "La sucursal activa cambió. Revisa la venta.",
      );
    const result = await checkoutCash(getDb(), {
      ...parsed.data,
      merchantId,
      branchId,
      userId,
    });
    if (!result.ok)
      return privateJson(
        {
          error: {
            code: result.error,
            message:
              result.error === "stale"
                ? "Los precios o existencias cambiaron. Actualiza y revisa la venta."
                : "No pudimos registrar el pago. Revisa la venta.",
          },
          ...(result.error === "stale" && "stale" in result
            ? { stale: result.stale }
            : {}),
        },
        {
          status:
            result.error === "stale" || result.error === "idempotency_conflict"
              ? 409
              : 400,
        },
      );
    return privateJson(result, { status: result.replayed ? 200 : 201 });
  },
);
