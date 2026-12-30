import "server-only";
import { and, eq, isNull } from "drizzle-orm";
import type { Database } from "@/adapters/db/create-db";
import { branches, merchantPreferences, merchants } from "@/adapters/db/schema";
import { publishedBranchCondition } from "./service";

export type MenuShareData =
  | { kind: "missing" | "unavailable" }
  | {
      kind: "published";
      name: string;
      catalogKind: "menu" | "catalog";
      logoKey: string | null;
      bannerKey: string | null;
    };

/** Consulta mínima y sin efectos secundarios para scrapers e imagen social. */
export async function getPublicMenuShareData(
  db: Database,
  code: string,
): Promise<MenuShareData> {
  if (!/^[0-9a-f]{32}$/.test(code)) return { kind: "missing" };
  const [merchant] = await db
    .select({
      id: merchants.id,
      name: merchants.name,
      catalogKind: merchantPreferences.publicCatalogKind,
      logoKey: merchants.menuLogoKey,
      bannerKey: merchants.menuBannerKey,
    })
    .from(merchants)
    .leftJoin(
      merchantPreferences,
      eq(merchantPreferences.merchantId, merchants.id),
    )
    .where(and(eq(merchants.publicCode, code), isNull(merchants.disabledAt)))
    .limit(1);
  if (!merchant) return { kind: "missing" };
  const published = await db
    .select({ id: branches.id })
    .from(branches)
    .where(publishedBranchCondition(merchant.id))
    .limit(1);
  if (!published.length) return { kind: "unavailable" };
  return {
    kind: "published",
    name: merchant.name,
    catalogKind: merchant.catalogKind === "catalog" ? "catalog" : "menu",
    logoKey: merchant.logoKey,
    bannerKey: merchant.bannerKey,
  };
}
