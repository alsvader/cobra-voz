import { z } from "zod";
import { getDb } from "@/adapters/db/client";
import { errorJson, privateJson } from "@/lib/security/responses";
import { withMerchantApi } from "@/modules/identity/api";
import { recordManualMenuPayment } from "@/modules/menu/manual-payments";

const bodySchema = z.strictObject({
  orderId: z.uuid(),
  idempotencyKey: z.string().min(1).max(128),
  amountCents: z.number().int().positive().max(2147483647),
  method: z.enum(["cash", "transfer"]),
});

export const POST = withMerchantApi(
  async (request, { merchantId, branchId, userId }) => {
    const parsed = bodySchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success)
      return errorJson(400, "invalid_request", "Revisa los datos del pago.");
    const result = await recordManualMenuPayment(getDb(), {
      ...parsed.data,
      merchantId,
      branchId,
      userId,
    });
    if (!result.ok)
      return errorJson(
        result.error === "not_found" ? 404 : 409,
        result.error,
        "No pudimos registrar el pago. Revisa el saldo y vuelve a intentarlo.",
      );
    return privateJson(result);
  },
);
