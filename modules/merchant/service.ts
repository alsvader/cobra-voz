import { eq } from "drizzle-orm";
import type { Database } from "@/adapters/db/create-db";
import { merchants } from "@/adapters/db/schema";
import { merchantNameSchema } from "./name";

/**
 * Datos del comercio que pueden llegar al cliente (A02, encabezado de P01).
 * Es una lista blanca explícita: el identificador de cuenta Pey
 * (`pey_bank_account_id`) y cualquier dato bancario nunca salen de aquí.
 */
export type MerchantProfileDto = {
  name: string;
  receivingAccountLabel: string | null;
  timezone: string;
};

export async function getMerchantProfile(
  db: Database,
  merchantId: string,
): Promise<MerchantProfileDto | null> {
  const [row] = await db
    .select({
      name: merchants.name,
      receivingAccountLabel: merchants.receivingAccountLabel,
      timezone: merchants.timezone,
    })
    .from(merchants)
    .where(eq(merchants.id, merchantId))
    .limit(1);

  return row ?? null;
}

export type UpdateMerchantNameResult =
  | { ok: true; profile: MerchantProfileDto }
  | { ok: false; error: "invalid_name" | "not_found" };

/**
 * Cambia solo el nombre del comercio indicado. La cuenta Pey no se toca.
 * El nombre se recorta y debe quedar entre 2 y 80 caracteres.
 */
export async function updateMerchantName(
  db: Database,
  merchantId: string,
  name: string,
): Promise<UpdateMerchantNameResult> {
  const parsed = merchantNameSchema.safeParse(name);
  if (!parsed.success) return { ok: false, error: "invalid_name" };

  const [row] = await db
    .update(merchants)
    .set({ name: parsed.data, updatedAt: new Date() })
    .where(eq(merchants.id, merchantId))
    .returning({
      name: merchants.name,
      receivingAccountLabel: merchants.receivingAccountLabel,
      timezone: merchants.timezone,
    });

  if (!row) return { ok: false, error: "not_found" };
  return { ok: true, profile: row };
}
