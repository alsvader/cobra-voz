import { and, asc, eq, isNull, sql } from "drizzle-orm";
import type { Database } from "@/adapters/db/create-db";
import { branches, merchantUsers } from "@/adapters/db/schema";
import { merchantNameSchema, sameMerchantName } from "@/modules/merchant/name";

/** Sucursal que recibe cada comercio al crearse o al migrar. */
export const PRINCIPAL_BRANCH_NAME = "Principal";

export const BRANCH_NAME_MESSAGE =
  "Escribe el nombre de la sucursal, entre 2 y 80 caracteres.";

export const BRANCH_NAME_TAKEN_MESSAGE =
  "Ya tienes una sucursal con ese nombre.";

export type BranchSummary = {
  id: string;
  name: string;
  isActive: boolean;
  disabledAt: Date | null;
};

/** La sucursal inicial del comercio. El nombre puede cambiar sin crear otra. */
export async function ensurePrincipalBranch(
  db: Database,
  merchantId: string,
): Promise<string> {
  const [marked] = await db
    .select({ id: branches.id })
    .from(branches)
    .where(
      and(eq(branches.merchantId, merchantId), eq(branches.isInitial, true)),
    )
    .limit(1);
  if (marked) return marked.id;

  const [oldest] = await db
    .select({ id: branches.id })
    .from(branches)
    .where(eq(branches.merchantId, merchantId))
    .orderBy(asc(branches.createdAt), asc(branches.id))
    .limit(1);
  if (oldest) {
    await db
      .update(branches)
      .set({ isInitial: true, updatedAt: new Date() })
      .where(eq(branches.id, oldest.id));
    return oldest.id;
  }

  await db
    .insert(branches)
    .values({
      merchantId,
      name: PRINCIPAL_BRANCH_NAME,
      isInitial: true,
    })
    .onConflictDoNothing();
  const [created] = await db
    .select({ id: branches.id })
    .from(branches)
    .where(
      and(eq(branches.merchantId, merchantId), eq(branches.isInitial, true)),
    )
    .limit(1);
  if (!created) throw new Error("No se pudo crear la sucursal principal.");
  return created.id;
}

async function oldestEnabledBranch(
  db: Database,
  merchantId: string,
  exceptBranchId?: string,
): Promise<{ id: string; name: string } | null> {
  const rows = await db
    .select({ id: branches.id, name: branches.name })
    .from(branches)
    .where(
      and(eq(branches.merchantId, merchantId), isNull(branches.disabledAt)),
    )
    .orderBy(asc(branches.createdAt), asc(branches.id));
  return rows.find((row) => row.id !== exceptBranchId) ?? null;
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
      .select({
        id: branches.id,
        name: branches.name,
        disabledAt: branches.disabledAt,
      })
      .from(branches)
      .where(
        and(
          eq(branches.id, member.branchId),
          eq(branches.merchantId, merchantId),
        ),
      )
      .limit(1);
    if (stored && !stored.disabledAt) {
      return { id: stored.id, name: stored.name };
    }
  }

  let replacement = await oldestEnabledBranch(db, merchantId);
  if (!replacement) {
    const id = await ensurePrincipalBranch(db, merchantId);
    const [row] = await db
      .select({ id: branches.id, name: branches.name })
      .from(branches)
      .where(eq(branches.id, id))
      .limit(1);
    replacement = row ?? null;
  }
  if (!replacement) {
    throw new Error("No se pudo resolver la sucursal activa.");
  }
  if (member) {
    await db
      .update(merchantUsers)
      .set({ branchId: replacement.id, updatedAt: new Date() })
      .where(
        and(
          eq(merchantUsers.userId, userId),
          eq(merchantUsers.merchantId, merchantId),
        ),
      );
  }
  return replacement;
}

export async function listBranchesForMerchant(
  db: Database,
  merchantId: string,
  activeBranchId: string,
  options?: { includeDisabled?: boolean },
): Promise<BranchSummary[]> {
  const rows = await db
    .select({
      id: branches.id,
      name: branches.name,
      disabledAt: branches.disabledAt,
    })
    .from(branches)
    .where(
      options?.includeDisabled
        ? eq(branches.merchantId, merchantId)
        : and(eq(branches.merchantId, merchantId), isNull(branches.disabledAt)),
    )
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
  exceptBranchId?: string,
): Promise<boolean> {
  const rows = await db
    .select({ id: branches.id, name: branches.name })
    .from(branches)
    .where(eq(branches.merchantId, merchantId));
  return rows.some(
    (row) => row.id !== exceptBranchId && sameMerchantName(row.name, name),
  );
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
    .select({ id: branches.id, disabledAt: branches.disabledAt })
    .from(branches)
    .where(and(eq(branches.id, branchId), eq(branches.merchantId, merchantId)))
    .limit(1);
  if (!branch || branch.disabledAt) return false;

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

/** Sucursal habilitada del comercio. Una deshabilitada no recibe cobros nuevos. */
export async function branchForMerchant(
  db: Database,
  merchantId: string,
  branchId: string,
): Promise<string> {
  if (branchId) {
    const [row] = await db
      .select({ id: branches.id, disabledAt: branches.disabledAt })
      .from(branches)
      .where(
        and(eq(branches.id, branchId), eq(branches.merchantId, merchantId)),
      )
      .limit(1);
    if (row && !row.disabledAt) return row.id;
  }
  const enabled = await oldestEnabledBranch(db, merchantId);
  if (enabled) return enabled.id;
  return ensurePrincipalBranch(db, merchantId);
}

/** Cuenta sucursales habilitadas. */
export async function countBranches(
  db: Database,
  merchantId: string,
): Promise<number> {
  const [row] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(branches)
    .where(
      and(eq(branches.merchantId, merchantId), isNull(branches.disabledAt)),
    );
  return Number(row?.total ?? 0);
}

export type BranchNameError = "invalid_name" | "name_taken" | "not_found";

/** Cambia el nombre. La marca de sucursal inicial no se mueve. */
export async function renameBranch(
  db: Database,
  merchantId: string,
  branchId: string,
  name: string,
): Promise<{ ok: true; name: string } | { ok: false; error: BranchNameError }> {
  const parsed = merchantNameSchema.safeParse(name);
  if (!parsed.success) return { ok: false, error: "invalid_name" };

  const [current] = await db
    .select({ id: branches.id, name: branches.name })
    .from(branches)
    .where(and(eq(branches.id, branchId), eq(branches.merchantId, merchantId)))
    .limit(1);
  if (!current) return { ok: false, error: "not_found" };
  if (sameMerchantName(current.name, parsed.data)) {
    return { ok: true, name: current.name };
  }
  if (await branchNameTaken(db, merchantId, parsed.data, branchId)) {
    return { ok: false, error: "name_taken" };
  }

  const [updated] = await db
    .update(branches)
    .set({ name: parsed.data, updatedAt: new Date() })
    .where(eq(branches.id, branchId))
    .returning({ name: branches.name });
  if (!updated) return { ok: false, error: "not_found" };
  return { ok: true, name: updated.name };
}

export type BranchAvailabilityError = "not_found" | "last_enabled";

/**
 * Deshabilitar no borra la sucursal ni sus cobros. La única habilitada se
 * queda. Si era la activa, los vínculos pasan a la habilitada más antigua.
 * Volver a habilitar no cambia cuál está activa.
 */
export async function setBranchEnabled(
  db: Database,
  input: {
    userId: string;
    merchantId: string;
    branchId: string;
    enabled: boolean;
  },
): Promise<
  | { ok: true; switched: boolean }
  | { ok: false; error: BranchAvailabilityError }
> {
  const [member] = await db
    .select({ branchId: merchantUsers.branchId })
    .from(merchantUsers)
    .where(
      and(
        eq(merchantUsers.userId, input.userId),
        eq(merchantUsers.merchantId, input.merchantId),
      ),
    )
    .limit(1);
  if (!member) return { ok: false, error: "not_found" };

  const [branch] = await db
    .select({ id: branches.id, disabledAt: branches.disabledAt })
    .from(branches)
    .where(
      and(
        eq(branches.id, input.branchId),
        eq(branches.merchantId, input.merchantId),
      ),
    )
    .limit(1);
  if (!branch) return { ok: false, error: "not_found" };

  if (input.enabled) {
    if (branch.disabledAt) {
      await db
        .update(branches)
        .set({ disabledAt: null, updatedAt: new Date() })
        .where(eq(branches.id, branch.id));
    }
    return { ok: true, switched: false };
  }

  if (branch.disabledAt) return { ok: true, switched: false };
  const enabled = await db
    .select({ id: branches.id })
    .from(branches)
    .where(
      and(
        eq(branches.merchantId, input.merchantId),
        isNull(branches.disabledAt),
      ),
    );
  if (enabled.length <= 1) return { ok: false, error: "last_enabled" };

  const replacement = await oldestEnabledBranch(
    db,
    input.merchantId,
    branch.id,
  );
  if (!replacement) return { ok: false, error: "last_enabled" };

  const now = new Date();
  await db.transaction(async (tx) => {
    await tx
      .update(branches)
      .set({ disabledAt: now, updatedAt: now })
      .where(eq(branches.id, branch.id));
    await tx
      .update(merchantUsers)
      .set({ branchId: replacement.id, updatedAt: now })
      .where(
        and(
          eq(merchantUsers.merchantId, input.merchantId),
          eq(merchantUsers.branchId, branch.id),
        ),
      );
  });
  return { ok: true, switched: member.branchId === branch.id };
}
