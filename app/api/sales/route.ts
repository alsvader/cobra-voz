import { getDb } from "@/adapters/db/client";
import { withMerchantApi } from "@/modules/identity/api";
import {
  parseMonthCut,
  parseMovementPeriod,
  parseMovementStatus,
  parseSalesPage,
} from "@/modules/sales/filter";
import { listMovements, SALES_PAGE_SIZE } from "@/modules/sales/service";
import { errorJson, privateJson } from "@/lib/security/responses";

/**
 * GET /api/sales — una página del historial del comercio de la sesión, del más
 * reciente al más antiguo. `periodo`, `corte` y `pagina` coinciden con Ventas.
 */
export const GET = withMerchantApi(async (request, { merchantId }) => {
  const url = new URL(request.url);
  const status = parseMovementStatus(url.searchParams.get("estado"));
  const period = parseMovementPeriod(url.searchParams.get("periodo"));
  const cut = parseMonthCut(url.searchParams.get("corte"));
  const pageNumber = parseSalesPage(url.searchParams.get("pagina"));
  try {
    const page = await listMovements({ db: getDb() }, merchantId, {
      status,
      period,
      cut,
      page: pageNumber,
    });
    if (!page.ok) {
      return errorJson(
        400,
        "invalid_cursor",
        "No pudimos continuar el historial.",
      );
    }
    return privateJson({
      movements: page.movements,
      page: page.page ?? 1,
      pageSize: page.pageSize ?? SALES_PAGE_SIZE,
      total: page.total ?? page.movements.length,
    });
  } catch (error) {
    console.error(
      JSON.stringify({
        event: "list_sales_failed",
        error: error instanceof Error ? error.name : "unknown",
      }),
    );
    return errorJson(
      500,
      "internal_error",
      "No pudimos consultar tus movimientos.",
    );
  }
});
