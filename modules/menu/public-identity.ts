import "server-only";
import { and, eq, isNull } from "drizzle-orm";
import type { Database } from "@/adapters/db/create-db";
import { merchants } from "@/adapters/db/schema";

/** Resolve both permanent legacy links and the readable public address. */
export async function resolvePublicMenuIdentity(db: Database, value: string) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) || value.length > 80)
    return null;
  const field = /^[0-9a-f]{32}$/.test(value)
    ? merchants.publicCode
    : merchants.publicSlug;
  const [merchant] = await db
    .select({
      publicCode: merchants.publicCode,
      publicSlug: merchants.publicSlug,
    })
    .from(merchants)
    .where(and(eq(field, value), isNull(merchants.disabledAt)))
    .limit(1);
  return merchant ?? null;
}

export function menuQueryString(
  query: Record<string, string | string[] | undefined>,
) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    for (const item of Array.isArray(value)
      ? value
      : value === undefined
        ? []
        : [value])
      params.append(key, item);
  }
  const result = params.toString();
  return result ? `?${result}` : "";
}
