import { and, eq } from "drizzle-orm";
import type { Database } from "@/adapters/db/create-db";
import { merchants, merchantUsers } from "@/adapters/db/schema";
import { merchantNameSchema, sameMerchantName } from "./name";

/**
 * Datos del comercio que pueden llegar al cliente (A02, encabezado de P01).
 * Es una lista blanca explícita: el identificador de cuenta Pey
 * (`pey_bank_account_id`) y cualquier dato bancario nunca salen de aquí.
 */
export type MerchantProfileDto = {
  name: string;
  receivingAccountLabel: string | null;
  timezone: string;
  menuLogoKey?: string | null;
  menuBannerKey?: string | null;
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
      menuLogoKey: merchants.menuLogoKey,
      menuBannerKey: merchants.menuBannerKey,
    })
    .from(merchants)
    .where(eq(merchants.id, merchantId))
    .limit(1);

  return row ?? null;
}

export type UpdateMerchantNameResult =
  | { ok: true; profile: MerchantProfileDto }
  | { ok: false; error: "invalid_name" | "name_taken" | "not_found" };

/** Otros comercios de la misma cuenta ya usan ese nombre. */
export async function merchantNameTaken(
  db: Database,
  userId: string,
  name: string,
  exceptMerchantId?: string,
): Promise<boolean> {
  const rows = await db
    .select({ id: merchants.id, name: merchants.name })
    .from(merchantUsers)
    .innerJoin(merchants, eq(merchants.id, merchantUsers.merchantId))
    .where(eq(merchantUsers.userId, userId));

  return rows.some(
    (row) => row.id !== exceptMerchantId && sameMerchantName(row.name, name),
  );
}

/**
 * Cambia solo el nombre del comercio indicado. La cuenta Pey no se toca.
 * El nombre se recorta y debe quedar entre 2 y 80 caracteres, sin repetirse
 * en otro comercio de la misma cuenta.
 */
export async function updateMerchantName(
  db: Database,
  merchantId: string,
  name: string,
  userId: string,
): Promise<UpdateMerchantNameResult> {
  const parsed = merchantNameSchema.safeParse(name);
  if (!parsed.success) return { ok: false, error: "invalid_name" };
  if (await merchantNameTaken(db, userId, parsed.data, merchantId)) {
    return { ok: false, error: "name_taken" };
  }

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

/** Renombra un comercio de la cuenta. Un id ajeno no cambia nada. */
export async function renameMerchantForMember(
  db: Database,
  userId: string,
  merchantId: string,
  name: string,
): Promise<
  | { ok: true; name: string }
  | { ok: false; error: "invalid_name" | "name_taken" | "not_found" }
> {
  const [member] = await db
    .select({ id: merchantUsers.id })
    .from(merchantUsers)
    .where(
      and(
        eq(merchantUsers.userId, userId),
        eq(merchantUsers.merchantId, merchantId),
      ),
    )
    .limit(1);
  if (!member) return { ok: false, error: "not_found" };

  const result = await updateMerchantName(db, merchantId, name, userId);
  if (!result.ok) return result;
  return { ok: true, name: result.profile.name };
}
