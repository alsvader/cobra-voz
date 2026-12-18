import { getDb } from "@/adapters/db/client";
import { errorJson } from "@/lib/security/responses";
import { createCounterPosterPdf } from "@/modules/counter/poster-pdf";
import { readCounterQr } from "@/modules/counter/service";
import { withMerchantApi } from "@/modules/identity/api";
import { getMerchantProfile } from "@/modules/merchant/service";

export const GET = withMerchantApi(
  async (request, { merchantId, branchId }) => {
    const params = new URL(request.url).searchParams;
    if (params.get("branchId") !== branchId) {
      return errorJson(
        409,
        "counter_branch_changed",
        "Vuelve a abrir Mostrador para imprimir el QR de la sucursal activa.",
      );
    }

    const db = getDb();
    const [qr, profile] = await Promise.all([
      readCounterQr(db, branchId),
      getMerchantProfile(db, merchantId),
    ]);
    if (qr?.status !== "ready") {
      return errorJson(
        409,
        "counter_qr_unavailable",
        "El QR de mostrador aún no está disponible.",
      );
    }

    const pdf = await createCounterPosterPdf({
      merchantName: profile?.name ?? "Tu comercio",
      payload: qr.payload,
      simulated: qr.simulated,
    });
    return new Response(pdf, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `${params.get("download") === "1" ? "attachment" : "inline"}; filename="cobravoz-mostrador.pdf"`,
        Vary: "Cookie",
      },
    });
  },
);
