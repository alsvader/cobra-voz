import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/adapters/db/client";
import { merchants } from "@/adapters/db/schema";
import { PeyNotConfiguredError, getPeyAdapter } from "@/adapters/pey";
import { idempotencyKeySchema } from "@/modules/charges/schemas";
import { checkoutRegisterSale } from "@/modules/register/checkout";
import { errorJson, privateJson } from "@/lib/security/responses";
import { selectMenuPaymentUrl } from "@/modules/menu/local-payment-guard";
import { createManualMenuOrder } from "@/modules/menu/manual-checkout";
import { chargeReference } from "@/modules/charges/reference";

const bodySchema = z.strictObject({
  branchId: z.uuid(),
  idempotencyKey: idempotencyKeySchema,
  whatsapp: z.string().max(20),
  customerName: z.string().trim().min(1).max(100).optional(),
  paymentMethod: z.enum(["codi", "cash", "transfer"]).optional(),
  deliveryMethod: z.enum(["pickup", "delivery"]).optional(),
  deliveryAddress: z.string().max(500).nullable().optional(),
  expectedDeliveryFeeCents: z.number().int().min(0).max(999999999).optional(),
  expectedDepositPercent: z.number().int().min(0).max(100).optional(),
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

const MESSAGES = {
  invalid_phone: "Escribe un WhatsApp de 10 dígitos.",
  paused: "Esta sucursal no acepta pedidos nuevos por ahora.",
  stale: "Los productos o las condiciones cambiaron. Revisa el total.",
  empty: "Agrega al menos un producto.",
  invalid: "No pudimos guardar el pedido.",
  unavailable: "El menú no está disponible.",
  idempotency_conflict: "Este pedido ya se envió con otros datos.",
  reference_in_use: "No pudimos abrir el pago. Inténtalo de nuevo.",
  merchant_not_found: "El menú no está disponible.",
} as const;

type RouteContext = { params: Promise<{ codigo: string }> };

/** Guarda el pedido y abre el enlace de Pey. El regreso no marca el pago. */
export async function POST(request: Request, { params }: RouteContext) {
  const { codigo } = await params;
  const json: unknown = await request.json().catch(() => undefined);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return errorJson(400, "invalid_request", "Solicitud no válida.");
  }

  const db = getDb();
  const [merchant] = await db
    .select({ id: merchants.id })
    .from(merchants)
    .where(and(eq(merchants.publicCode, codigo), isNull(merchants.disabledAt)))
    .limit(1);
  if (!merchant) {
    return errorJson(404, "not_found", "El menú no está disponible.");
  }

  if (
    parsed.data.paymentMethod === "cash" ||
    parsed.data.paymentMethod === "transfer"
  ) {
    const result = await createManualMenuOrder(db, {
      merchantId: merchant.id,
      branchId: parsed.data.branchId,
      idempotencyKey: parsed.data.idempotencyKey,
      whatsapp: parsed.data.whatsapp,
      customerName: parsed.data.customerName,
      lines: parsed.data.lines,
      paymentMethod: parsed.data.paymentMethod,
      deliveryMethod: parsed.data.deliveryMethod ?? "pickup",
      deliveryAddress: parsed.data.deliveryAddress ?? null,
      expectedDeliveryFeeCents: parsed.data.expectedDeliveryFeeCents,
      expectedDepositPercent: parsed.data.expectedDepositPercent,
    });
    if (!result.ok)
      return privateJson(
        {
          error: {
            code: result.error,
            message: MESSAGES[result.error] ?? "No pudimos guardar el pedido.",
          },
          stale: result.error === "stale" ? result.stale : undefined,
        },
        { status: result.error === "stale" ? 409 : 400 },
      );
    return privateJson(
      {
        accessToken: result.accessToken,
        reference: chargeReference(result.id),
        totalCents: result.totalCents,
        paymentUrl: null,
        replayed: result.replayed,
      },
      { status: result.replayed ? 200 : 201 },
    );
  }

  let pey;
  try {
    pey = getPeyAdapter();
  } catch (error) {
    if (error instanceof PeyNotConfiguredError) {
      return errorJson(
        503,
        "provider_not_configured",
        "El pago no está disponible por ahora.",
      );
    }
    throw error;
  }

  try {
    const result = await checkoutRegisterSale(
      { db, pey },
      {
        merchantId: merchant.id,
        branchId: parsed.data.branchId,
        idempotencyKey: parsed.data.idempotencyKey,
        lines: parsed.data.lines,
        mode: "menu",
        whatsapp: parsed.data.whatsapp,
        customerName: parsed.data.customerName,
        deliveryMethod: parsed.data.deliveryMethod,
        deliveryAddress: parsed.data.deliveryAddress,
        expectedDeliveryFeeCents: parsed.data.expectedDeliveryFeeCents,
        expectedDepositPercent: parsed.data.expectedDepositPercent,
      },
    );
    if (!result.ok) {
      const code = result.error;
      return privateJson(
        {
          error: {
            code,
            message: MESSAGES[code] ?? "No pudimos guardar el pedido.",
          },
          stale: result.error === "stale" ? (result.stale ?? []) : undefined,
        },
        { status: result.error === "stale" ? 409 : 400 },
      );
    }
    return privateJson(
      {
        accessToken: result.accessToken,
        reference: result.charge.reference,
        totalCents: result.totalCents,
        paymentUrl: selectMenuPaymentUrl(
          result.charge.paymentLink?.url ?? null,
          result.accessToken ?? null,
          request.headers.get("host"),
          pey.kind,
        ),
        chargeStatus: result.charge.status,
        replayed: result.replayed,
      },
      { status: result.replayed ? 200 : 201 },
    );
  } catch (error) {
    console.error(
      JSON.stringify({
        event: "menu_checkout_failed",
        error: error instanceof Error ? error.name : "unknown",
      }),
    );
    return errorJson(
      500,
      "internal_error",
      "No pudimos guardar el pedido. Inténtalo de nuevo.",
    );
  }
}
