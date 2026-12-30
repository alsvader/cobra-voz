import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/adapters/db/client";
import { merchants } from "@/adapters/db/schema";
import { withMerchantApi } from "@/modules/identity/api";
import { errorJson, privateJson } from "@/lib/security/responses";

const schema = z.strictObject({ enabled: z.boolean() });

export const PATCH = withMerchantApi(async (request, { merchantId }) => {
  const parsed = schema.safeParse(await request.json().catch(() => undefined));
  if (!parsed.success)
    return errorJson(400, "invalid_request", "Solicitud no válida.");
  const [merchant] = await getDb()
    .update(merchants)
    .set({ menuFestiveEnabled: parsed.data.enabled, updatedAt: new Date() })
    .where(eq(merchants.id, merchantId))
    .returning({ enabled: merchants.menuFestiveEnabled });
  if (!merchant) return errorJson(404, "not_found", "Comercio no encontrado.");
  return privateJson(merchant);
});
