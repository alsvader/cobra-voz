import { getDb } from "@/adapters/db/client";
import { getPeyAdapter } from "@/adapters/pey";
import { isSameOrigin } from "@/lib/security/origin";
import { errorJson, privateJson } from "@/lib/security/responses";
import { isLocalMenuSimulatorAllowed } from "@/modules/menu/local-payment-guard";
import {
  simulateLocalMenuPayment,
  simulateLocalMenuStep,
} from "@/modules/menu/local-payment";

/** Herramienta de pruebas: solo localhost, BD local y enlaces mock. */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  if (
    !isLocalMenuSimulatorAllowed(request.headers.get("host")) ||
    getPeyAdapter().kind !== "mock"
  )
    return errorJson(404, "not_found", "No encontrado.");
  if (!isSameOrigin(request))
    return errorJson(403, "invalid_origin", "Origen no permitido.");
  const { token } = await params;
  const body: unknown = await request.json().catch(() => null);
  const action =
    body && typeof body === "object" && "action" in body ? body.action : null;
  if (
    action !== "pay" &&
    action !== "preparing" &&
    action !== "ready" &&
    action !== "delivered"
  )
    return errorJson(400, "invalid_action", "Acción no válida.");
  const ok =
    action === "pay"
      ? await simulateLocalMenuPayment(getDb(), token)
      : await simulateLocalMenuStep(getDb(), token, action);
  return ok
    ? privateJson({ ok: true })
    : errorJson(
        409,
        "unavailable",
        "Esta acción de prueba ya no está disponible.",
      );
}
