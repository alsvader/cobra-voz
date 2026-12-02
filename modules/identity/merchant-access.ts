import { and, asc, eq } from "drizzle-orm";
import type { Database } from "@/adapters/db/create-db";
import { merchants, merchantUsers } from "@/adapters/db/schema";

/**
 * Comercio activo de un usuario de Auth, o `null` si no tiene ninguno.
 *
 * Tener sesión NO da acceso global (Architecture §3): el `merchant_id` que usa
 * el resto del sistema sale siempre de aquí, jamás de la petición del cliente.
 * Si ninguna membresía está marcada, se activa la más antigua.
 */
export async function findMerchantIdForUser(
  db: Database,
  userId: string,
): Promise<string | null> {
  const rows = await db
    .select({
      merchantId: merchantUsers.merchantId,
      isActive: merchantUsers.isActive,
    })
    .from(merchantUsers)
    .where(eq(merchantUsers.userId, userId))
    .orderBy(asc(merchantUsers.createdAt), asc(merchantUsers.id));

  if (rows.length === 0) return null;
  const active = rows.find((row) => row.isActive);
  if (active) return active.merchantId;

  const oldest = rows[0];
  await db
    .update(merchantUsers)
    .set({ isActive: true, updatedAt: new Date() })
    .where(
      and(
        eq(merchantUsers.userId, userId),
        eq(merchantUsers.merchantId, oldest.merchantId),
      ),
    );
  return oldest.merchantId;
}

export type MerchantMembership = {
  id: string;
  name: string;
  isActive: boolean;
};

/** Comercios de la cuenta, del más antiguo al más nuevo. */
export async function listMerchantsForUser(
  db: Database,
  userId: string,
): Promise<MerchantMembership[]> {
  const rows = await db
    .select({
      id: merchants.id,
      name: merchants.name,
      isActive: merchantUsers.isActive,
    })
    .from(merchantUsers)
    .innerJoin(merchants, eq(merchants.id, merchantUsers.merchantId))
    .where(eq(merchantUsers.userId, userId))
    .orderBy(asc(merchantUsers.createdAt), asc(merchantUsers.id));

  return rows;
}

/**
 * Deja activo un comercio de la cuenta. Un id ajeno no cambia nada.
 * Primero se apagan los demás vínculos, para no chocar con el índice parcial.
 */
export async function activateMerchantForUser(
  db: Database,
  userId: string,
  merchantId: string,
): Promise<boolean> {
  return db.transaction(async (tx) => {
    const [member] = await tx
      .select({ id: merchantUsers.id })
      .from(merchantUsers)
      .where(
        and(
          eq(merchantUsers.userId, userId),
          eq(merchantUsers.merchantId, merchantId),
        ),
      )
      .limit(1);
    if (!member) return false;

    const now = new Date();
    await tx
      .update(merchantUsers)
      .set({ isActive: false, updatedAt: now })
      .where(eq(merchantUsers.userId, userId));
    await tx
      .update(merchantUsers)
      .set({ isActive: true, updatedAt: now })
      .where(
        and(
          eq(merchantUsers.userId, userId),
          eq(merchantUsers.merchantId, merchantId),
        ),
      );
    return true;
  });
}
