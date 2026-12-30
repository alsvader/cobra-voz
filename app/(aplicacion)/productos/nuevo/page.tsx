import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getDb } from "@/adapters/db/client";
import { createUnifiedProductAction } from "@/app/(aplicacion)/productos/actions";
import { ContextSwitches } from "@/components/home/context-switches";
import { AdminContextHeader } from "@/components/merchant/admin-context-header";
import { CatalogFrame } from "@/components/catalog/catalog-frame";
import { CatalogTabs } from "@/components/catalog/catalog-tabs";
import { NewProductForm } from "@/components/catalog/new-product-form";
import { AppShell } from "@/components/ui/app-shell";
import { buttonVariants } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";
import {
  findActiveBranchForUser,
  listBranchesForMerchant,
} from "@/modules/branches/service";
import { listCategories } from "@/modules/catalog/service";
import { requireMerchantContext } from "@/modules/identity/guards";
import { getMerchantProfile } from "@/modules/merchant/service";
import { ROUTES } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Agregar producto",
  description: "Registra un producto del negocio.",
};

type Search = Promise<{ error?: string; nombre?: string }>;

export default function NuevoProductoPage({
  searchParams,
}: {
  searchParams: Search;
}) {
  return (
    <Suspense fallback={<FormSkeleton />}>
      <FormContent searchParams={searchParams} />
    </Suspense>
  );
}

async function FormContent({ searchParams }: { searchParams: Search }) {
  await searchParams;
  const { merchantId, userId } = await requireMerchantContext();
  const db = getDb();
  let categories;
  let profile;
  let branch;
  let branches;
  try {
    [categories, profile, branch] = await Promise.all([
      listCategories(db, merchantId),
      getMerchantProfile(db, merchantId),
      findActiveBranchForUser(db, userId, merchantId),
    ]);
    branches = await listBranchesForMerchant(db, merchantId, branch.id, {
      includeDisabled: false,
    });
  } catch {
    return <FormError />;
  }
  const context = {
    merchantName: profile?.name ?? "Tu comercio",
    branchName: branch.name,
    desde: ROUTES.newProduct,
  };

  return (
    <CatalogFrame
      current="productos"
      workspaceHeader={
        <AdminContextHeader
          {...context}
          backHref={ROUTES.products}
          backLabel="Volver a productos"
        />
      }
    >
      <div className="flex flex-col gap-4">
        <header className="flex flex-wrap items-center justify-between gap-3 xl:mb-4">
          <h1 className="text-2xl font-bold text-foreground xl:text-3xl">
            Agregar producto
          </h1>
          <ContextSwitches
            {...context}
            compact
            className="hidden max-w-[35rem] xl:flex"
          />
        </header>
        <CatalogTabs current="productos" className="hidden md:block" />
        <div className="mx-auto w-full max-w-xl rounded-lg border border-border bg-surface p-4 [&_button]:text-lg [&_button]:font-bold [&_label]:font-bold md:p-6">
          <NewProductForm
            action={createUnifiedProductAction}
            categories={categories.map((category) => category.name)}
            branches={branches}
            activeBranchId={branch.id}
            initialKey={randomUUID()}
          />
        </div>
      </div>
    </CatalogFrame>
  );
}

function FormError() {
  return (
    <CatalogFrame current="productos">
      <div className="flex flex-col gap-4">
        <h1 className="text-2xl font-bold text-foreground xl:text-3xl">
          Agregar producto
        </h1>
        <Notice
          tone="error"
          label="No pudimos cargar el formulario"
          action={
            <Link
              href={ROUTES.newProduct}
              className={buttonVariants({ variant: "outline", size: "md" })}
            >
              Reintentar
            </Link>
          }
        >
          Revisa tu conexión e inténtalo de nuevo.
        </Notice>
      </div>
    </CatalogFrame>
  );
}

function FormSkeleton() {
  return (
    <AppShell frame="workspace">
      <div className="flex flex-col gap-5 py-4" aria-hidden="true">
        <Skeleton className="h-14 rounded-md" />
        <Skeleton className="h-14 rounded-button" />
      </div>
    </AppShell>
  );
}
