import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { eq } from "drizzle-orm";
import { merchantPreferences } from "@/adapters/db/schema";
import { getDb } from "@/adapters/db/client";
import { isMockPeyAllowed } from "@/adapters/pey";
import { RegisterFrame } from "@/components/register/register-frame";
import { RegisterCart } from "@/components/register/register-cart";
import { AppShell } from "@/components/ui/app-shell";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Package } from "lucide-react";
import { findActiveBranchForUser } from "@/modules/branches/service";
import { listBranchCatalog, listProducts } from "@/modules/catalog/service";
import { requireMerchantContext } from "@/modules/identity/guards";
import { buttonVariants } from "@/components/ui/button";
import { getMerchantProfile } from "@/modules/merchant/service";
import { ROUTES } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Cobrar productos",
  description:
    "Arma la venta de la sucursal activa y cobra con efectivo o CoDi.",
};

export default function CajaPage() {
  return (
    <Suspense fallback={<CartSkeleton />}>
      <CartContent />
    </Suspense>
  );
}

async function CartContent() {
  const { merchantId, userId } = await requireMerchantContext();
  const db = getDb();
  const branch = await findActiveBranchForUser(db, userId, merchantId);
  const [offers, products, profile, preferences] = await Promise.all([
    listBranchCatalog(db, merchantId, branch.id),
    listProducts(db, merchantId),
    getMerchantProfile(db, merchantId),
    db
      .select({ deliveryFeeCents: merchantPreferences.deliveryFeeCents })
      .from(merchantPreferences)
      .where(eq(merchantPreferences.merchantId, merchantId))
      .limit(1),
  ]);
  const photoIds = products
    .filter((product) => product.photoObjectKey)
    .map((product) => product.id);

  return (
    <RegisterFrame
      merchantName={profile?.name ?? "Tu comercio"}
      branchName={branch.name}
      empty={offers.length === 0}
    >
      {offers.length === 0 ? (
        <EmptyState
          icon={Package}
          title="Esta sucursal no tiene productos"
          description="Asigna productos desde el catálogo del negocio."
          action={
            <Link
              href={ROUTES.products}
              className={buttonVariants({ variant: "outline", size: "md" })}
            >
              Ir a productos
            </Link>
          }
        />
      ) : (
        <RegisterCart
          deliveryFeeCents={preferences[0]?.deliveryFeeCents ?? 0}
          branchId={branch.id}
          branchName={branch.name}
          offers={offers}
          photoIds={photoIds}
          pilotFixedCent={
            !isMockPeyAllowed({
              NEXT_PUBLIC_APP_ENV: process.env.NEXT_PUBLIC_APP_ENV,
              VERCEL_ENV: process.env.VERCEL_ENV,
            })
          }
        />
      )}
    </RegisterFrame>
  );
}

function CartSkeleton() {
  return (
    <AppShell>
      <div className="flex flex-col gap-3 py-4" aria-hidden="true">
        <Skeleton className="h-16 rounded-lg" />
        <Skeleton className="h-14 rounded-button" />
      </div>
    </AppShell>
  );
}
