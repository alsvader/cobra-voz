import { loadEnvFile } from "node:process";

loadEnvFile(".env.local");

const { createDb } = await import("../../../../../adapters/db/create-db.ts");
const { merchants, branches, merchantUsers, merchantPreferences } =
  await import("../../../../../adapters/db/schema/merchants.ts");
const { like, inArray } = await import("drizzle-orm");
const { deleteAuthUser, readAuthAdminConfig } = await import(
  "../../../../../scripts/db/auth-admin.ts"
);

const { db, close } = createDb(process.env.DATABASE_URL, { max: 1 });
try {
  const rows = await db
    .select({ id: merchants.id })
    .from(merchants)
    .where(like(merchants.name, "Café Central %"));
  const ids = rows.map((row) => row.id);
  console.log(`comercios de captura: ${ids.length}`);
  if (ids.length === 0) process.exit(0);
  const users = await db
    .select({ userId: merchantUsers.userId })
    .from(merchantUsers)
    .where(inArray(merchantUsers.merchantId, ids));
  await db.delete(merchantUsers).where(inArray(merchantUsers.merchantId, ids));
  await db
    .delete(merchantPreferences)
    .where(inArray(merchantPreferences.merchantId, ids));
  await db.delete(branches).where(inArray(branches.merchantId, ids));
  await db.delete(merchants).where(inArray(merchants.id, ids));
  const config = readAuthAdminConfig();
  for (const user of users) await deleteAuthUser(config, user.userId);
  console.log("limpieza lista");
} finally {
  await close();
}
