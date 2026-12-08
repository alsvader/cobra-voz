import { getDb } from "@/adapters/db/client";
import { errorJson, privateJson } from "@/lib/security/responses";
import { listCounterPayments } from "@/modules/counter/service";
import { withMerchantApi } from "@/modules/identity/api";

/** Pagos recientes del QR de mostrador. La pantalla los consulta cada pocos segundos. */
export const GET = withMerchantApi(
  async (request, { merchantId, branchId }) => {
    if (new URL(request.url).searchParams.get("branchId") !== branchId) {
      return errorJson(
        409,
        "counter_branch_changed",
        "La sucursal activa cambió.",
      );
    }

    const payments = await listCounterPayments(
      getDb(),
      merchantId,
      undefined,
      branchId,
    );
    return privateJson({ payments });
  },
);
