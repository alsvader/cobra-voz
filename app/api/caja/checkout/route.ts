import { z } from "zod";
import { getDb } from "@/adapters/db/client";
import { PeyNotConfiguredError, getPeyAdapter } from "@/adapters/pey";
import { idempotencyKeySchema } from "@/modules/charges/schemas";
import { withMerchantApi } from "@/modules/identity/api";
import { checkoutRegisterSale } from "@/modules/register/checkout";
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
  cartStartedAt: z.string().max(40).optional(),
  priceCorrections: z.number().int().min(0).max(99).optional(),
});

/**
 * Confirma el carrito de la sucursal activa, aparta lo contado y crea el cobro.
 * El borrador no llega aquí: cancelar la venta no llama a esta ruta.
 */
export const POST = withMerchantApi(
  async (request, { merchantId, branchId }) => {
    const json: unknown = await request.json().catch(() => undefined);
    const parsed = bodySchema.safeParse(json);
    if (!parsed.success) {
      return errorJson(400, "invalid_request", "Solicitud no válida.");
    }
    if (parsed.data.branchId !== branchId) {
      return errorJson(
        409,
        "branch_changed",
        "La sucursal activa cambió. Vuelve a armar la venta.",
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
          "El cobro con QR no está disponible por ahora.",
        );
      }
      throw error;
    }

    try {
      const result = await checkoutRegisterSale(
        { db: getDb(), pey },
        {
          merchantId,
          branchId,
        idempotencyKey: parsed.data.idempotencyKey,
        lines: parsed.data.lines,
        cartStartedAt: parsed.data.cartStartedAt,
        priceCorrections: parsed.data.priceCorrections,
      },
      );
      if (!result.ok) {
        if (result.error === "stale") {
          return privateJson(
            {
              error: {
                code: "stale",
                message: "Algunos productos cambiaron. Revisa el total.",
              },
              stale: result.stale ?? [],
            },
            { status: 409 },
          );
        }
        return errorJson(400, result.error, "No pudimos cobrar esa venta.");
      }
      return privateJson(
        { charge: result.charge, replayed: result.replayed },
        { status: result.replayed ? 200 : 201 },
      );
    } catch (error) {
      console.error(
        JSON.stringify({
          event: "register_checkout_failed",
          error: error instanceof Error ? error.name : "unknown",
        }),
      );
      return errorJson(
        500,
        "internal_error",
        "No pudimos cobrar. Inténtalo de nuevo.",
      );
    }
  },
);
