import { getDb } from "@/adapters/db/client";
import { errorJson, privateJson } from "@/lib/security/responses";
import { withMerchantApi } from "@/modules/identity/api";
import {
  MERCHANT_NAME_MESSAGE,
  MERCHANT_NAME_TAKEN_MESSAGE,
  updateMerchantNameSchema,
} from "@/modules/merchant/name";
import { updateMerchantName } from "@/modules/merchant/service";

/** PATCH /api/merchant — cambia el nombre del comercio de la sesión. */
export const PATCH = withMerchantApi(
  async (request, { merchantId, userId }) => {
    const body: unknown = await request.json().catch(() => undefined);
    const parsed = updateMerchantNameSchema.safeParse(body);

    if (!parsed.success) {
      const invalidName = parsed.error.issues.every(
        (issue) => issue.path[0] === "name",
      );
      if (invalidName) {
        return errorJson(400, "invalid_name", MERCHANT_NAME_MESSAGE);
      }
      return errorJson(400, "invalid_request", "Solicitud no válida.");
    }

    const result = await updateMerchantName(
      getDb(),
      merchantId,
      parsed.data.name,
      userId,
    );
    if (!result.ok) {
      if (result.error === "invalid_name") {
        return errorJson(400, "invalid_name", MERCHANT_NAME_MESSAGE);
      }
      if (result.error === "name_taken") {
        return errorJson(409, "name_taken", MERCHANT_NAME_TAKEN_MESSAGE);
      }
      return errorJson(404, "not_found", "No encontramos tu comercio.");
    }

    return privateJson(result.profile);
  },
);
