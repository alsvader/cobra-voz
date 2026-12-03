import { and, asc, eq, isNull } from "drizzle-orm";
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
      disabledAt: merchants.disabledAt,
    })
    .from(merchantUsers)
    .innerJoin(merchants, eq(merchants.id, merchantUsers.merchantId))
    .where(eq(merchantUsers.userId, userId))
    .orderBy(asc(merchantUsers.createdAt), asc(merchantUsers.id));

  if (rows.length === 0) return null;
  const enabled = rows.filter((row) => row.disabledAt == null);
  const pool = enabled.length > 0 ? enabled : rows;
  const active = pool.find((row) => row.isActive);
  if (active) return active.merchantId;

  const oldest = pool[0];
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
  disabledAt: Date | null;
};

/** Comercios de la cuenta, del más antiguo al más nuevo. */
export async function listMerchantsForUser(
  db: Database,
  userId: string,
  options?: { includeDisabled?: boolean },
): Promise<MerchantMembership[]> {
  const rows = await db
    .select({
      id: merchants.id,
      name: merchants.name,
      isActive: merchantUsers.isActive,
      disabledAt: merchants.disabledAt,
    })
    .from(merchantUsers)
    .innerJoin(merchants, eq(merchants.id, merchantUsers.merchantId))
    .where(
      options?.includeDisabled
        ? eq(merchantUsers.userId, userId)
        : and(eq(merchantUsers.userId, userId), isNull(merchants.disabledAt)),
    )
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
      .select({ id: merchantUsers.id, disabledAt: merchants.disabledAt })
      .from(merchantUsers)
      .innerJoin(merchants, eq(merchants.id, merchantUsers.merchantId))
      .where(
        and(
          eq(merchantUsers.userId, userId),
          eq(merchantUsers.merchantId, merchantId),
        ),
      )
      .limit(1);
    if (!member || member.disabledAt) return false;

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

export type MerchantAvailabilityError = "not_found" | "last_enabled";

/**
 * Deshabilitar no borra el comercio ni sus cobros. El único habilitado de la
 * cuenta se queda. Si era el activo, la sesión pasa al habilitado más antiguo.
 * Volver a habilitar no cambia cuál está activo.
 */
export async function setMerchantEnabledForUser(
  db: Database,
  input: { userId: string; merchantId: string; enabled: boolean },
): Promise<
  | { ok: true; switched: boolean }
  | { ok: false; error: MerchantAvailabilityError }
> {
  const memberships = await db
    .select({
      merchantId: merchantUsers.merchantId,
      isActive: merchantUsers.isActive,
      disabledAt: merchants.disabledAt,
      createdAt: merchantUsers.createdAt,
    })
    .from(merchantUsers)
    .innerJoin(merchants, eq(merchants.id, merchantUsers.merchantId))
    .where(eq(merchantUsers.userId, input.userId))
    .orderBy(asc(merchantUsers.createdAt), asc(merchantUsers.id));

  const current = memberships.find(
    (row) => row.merchantId === input.merchantId,
  );
  if (!current) return { ok: false, error: "not_found" };

  if (input.enabled) {
    if (current.disabledAt) {
      await db
        .update(merchants)
        .set({ disabledAt: null, updatedAt: new Date() })
        .where(eq(merchants.id, input.merchantId));
    }
    return { ok: true, switched: false };
  }

  if (current.disabledAt) return { ok: true, switched: false };
  const enabled = memberships.filter((row) => row.disabledAt == null);
  if (enabled.length <= 1) return { ok: false, error: "last_enabled" };

  const now = new Date();
  await db
    .update(merchants)
    .set({ disabledAt: now, updatedAt: now })
    .where(eq(merchants.id, input.merchantId));

  if (!current.isActive) return { ok: true, switched: false };

  const replacement = enabled.find(
    (row) => row.merchantId !== input.merchantId,
  );
  if (!replacement) return { ok: false, error: "last_enabled" };
  const activated = await activateMerchantForUser(
    db,
    input.userId,
    replacement.merchantId,
  );
  if (!activated) return { ok: false, error: "not_found" };
  return { ok: true, switched: true };
}
