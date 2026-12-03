import { and, asc, eq, sql } from "drizzle-orm";
import type { Database } from "@/adapters/db/create-db";
import { branches, merchantUsers } from "@/adapters/db/schema";
import { merchantNameSchema, sameMerchantName } from "@/modules/merchant/name";

/** Sucursal que recibe cada comercio al crearse o al migrar. */
export const PRINCIPAL_BRANCH_NAME = "Principal";

export const BRANCH_NAME_TAKEN_MESSAGE =
  "Ya tienes una sucursal con ese nombre.";

export type BranchSummary = {
  id: string;
  name: string;
  isActive: boolean;
};

/** Crea «Principal» si el comercio todavía no la tiene. */
export async function ensurePrincipalBranch(
  db: Database,
  merchantId: string,
): Promise<string> {
  const [existing] = await db
    .select({ id: branches.id })
    .from(branches)
    .where(
      and(
        eq(branches.merchantId, merchantId),
        eq(branches.name, PRINCIPAL_BRANCH_NAME),
      ),
    )
    .limit(1);
  if (existing) return existing.id;

  await db
    .insert(branches)
    .values({ merchantId, name: PRINCIPAL_BRANCH_NAME })
    .onConflictDoNothing();
  const [created] = await db
    .select({ id: branches.id })
    .from(branches)
    .where(
      and(
        eq(branches.merchantId, merchantId),
        eq(branches.name, PRINCIPAL_BRANCH_NAME),
      ),
    )
    .limit(1);
  if (!created) throw new Error("No se pudo crear la sucursal principal.");
  return created.id;
}

/**
 * Sucursal activa del usuario en el comercio. Si el vínculo apunta afuera,
 * se corrige a «Principal».
 */
export async function findActiveBranchForUser(
  db: Database,
  userId: string,
  merchantId: string,
): Promise<{ id: string; name: string }> {
  const [member] = await db
    .select({ branchId: merchantUsers.branchId })
    .from(merchantUsers)
    .where(
      and(
        eq(merchantUsers.userId, userId),
        eq(merchantUsers.merchantId, merchantId),
      ),
    )
    .limit(1);

  if (member) {
    const [stored] = await db
      .select({ id: branches.id, name: branches.name })
      .from(branches)
      .where(
        and(
          eq(branches.id, member.branchId),
          eq(branches.merchantId, merchantId),
        ),
      )
      .limit(1);
    if (stored) return stored;
  }

  const principalId = await ensurePrincipalBranch(db, merchantId);
  if (member) {
    await db
      .update(merchantUsers)
      .set({ branchId: principalId, updatedAt: new Date() })
      .where(
        and(
          eq(merchantUsers.userId, userId),
          eq(merchantUsers.merchantId, merchantId),
        ),
      );
  }
  return { id: principalId, name: PRINCIPAL_BRANCH_NAME };
}

export async function listBranchesForMerchant(
  db: Database,
  merchantId: string,
  activeBranchId: string,
): Promise<BranchSummary[]> {
  const rows = await db
    .select({ id: branches.id, name: branches.name })
    .from(branches)
    .where(eq(branches.merchantId, merchantId))
    .orderBy(asc(branches.createdAt), asc(branches.id));

  return rows.map((row) => ({
    ...row,
    isActive: row.id === activeBranchId,
  }));
}

async function branchNameTaken(
  db: Database,
  merchantId: string,
  name: string,
): Promise<boolean> {
  const rows = await db
    .select({ name: branches.name })
    .from(branches)
    .where(eq(branches.merchantId, merchantId));
  return rows.some((row) => sameMerchantName(row.name, name));
}

export type AdditionalBranchError = "invalid_name" | "name_taken";

/**
 * Otra sucursal del comercio activo. No crea comercio ni toca la cuenta Pey.
 * La nueva queda activa para ese usuario.
 */
export async function insertAdditionalBranch(
  db: Database,
  input: { userId: string; merchantId: string; name: string },
): Promise<
  { ok: true; branchId: string } | { ok: false; error: AdditionalBranchError }
> {
  const parsed = merchantNameSchema.safeParse(input.name);
  if (!parsed.success) return { ok: false, error: "invalid_name" };

  return db.transaction(async (tx) => {
    if (await branchNameTaken(tx as never, input.merchantId, parsed.data)) {
      return { ok: false, error: "name_taken" };
    }
    const [created] = await tx
      .insert(branches)
      .values({ merchantId: input.merchantId, name: parsed.data })
      .returning({ id: branches.id });
    if (!created) throw new Error("No se pudo crear la sucursal.");
    await tx
      .update(merchantUsers)
      .set({ branchId: created.id, updatedAt: new Date() })
      .where(
        and(
          eq(merchantUsers.userId, input.userId),
          eq(merchantUsers.merchantId, input.merchantId),
        ),
      );
    return { ok: true, branchId: created.id };
  });
}

/** Deja activa una sucursal del comercio. Un id ajeno no cambia nada. */
export async function activateBranchForUser(
  db: Database,
  userId: string,
  merchantId: string,
  branchId: string,
): Promise<boolean> {
  const [branch] = await db
    .select({ id: branches.id })
    .from(branches)
    .where(and(eq(branches.id, branchId), eq(branches.merchantId, merchantId)))
    .limit(1);
  if (!branch) return false;

  const [member] = await db
    .update(merchantUsers)
    .set({ branchId, updatedAt: new Date() })
    .where(
      and(
        eq(merchantUsers.userId, userId),
        eq(merchantUsers.merchantId, merchantId),
      ),
    )
    .returning({ id: merchantUsers.id });
  return Boolean(member);
}

/** La sucursal pertenece al comercio. Si no, se usa «Principal». */
export async function branchForMerchant(
  db: Database,
  merchantId: string,
  branchId: string,
): Promise<string> {
  if (!branchId) return ensurePrincipalBranch(db, merchantId);
  const [row] = await db
    .select({ id: branches.id })
    .from(branches)
    .where(and(eq(branches.id, branchId), eq(branches.merchantId, merchantId)))
    .limit(1);
  if (row) return row.id;
  return ensurePrincipalBranch(db, merchantId);
}

/** Cuenta sucursales sin traer la lista cuando solo hace falta el número. */
export async function countBranches(
  db: Database,
  merchantId: string,
): Promise<number> {
  const [row] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(branches)
    .where(eq(branches.merchantId, merchantId));
  return Number(row?.total ?? 0);
}
