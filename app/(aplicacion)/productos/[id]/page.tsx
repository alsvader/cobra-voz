import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ImageIcon } from "lucide-react";
import { getDb } from "@/adapters/db/client";
import {
  adjustStockAction,
  archiveProductAction,
  assignBranchAction,
  unassignBranchAction,
  updateOfferAction,
  updateProductAction,
  uploadPhotoAction,
} from "@/app/(aplicacion)/productos/actions";
import { catalogErrorMessage } from "@/components/catalog/messages";
import { CatalogFrame } from "@/components/catalog/catalog-frame";
import { CatalogTabs } from "@/components/catalog/catalog-tabs";
import { ProductForm } from "@/components/catalog/product-form";
import { ProductPhotoForm } from "@/components/catalog/product-photo-form";
import { BranchDetail } from "@/components/catalog/branch-detail";
import { OfferPriceFields } from "@/components/catalog/offer-price-fields";
import { UnsavedProductGuard } from "@/components/catalog/unsaved-product-guard";
import { AdminContextHeader } from "@/components/merchant/admin-context-header";
import { ContextSwitches } from "@/components/home/context-switches";
import { AppShell } from "@/components/ui/app-shell";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";
import { TextField } from "@/components/ui/text-field";
import { centsToInputValue, formatMxn } from "@/modules/charges/amount";
import {
  formatMarginPercent,
  isLoss,
  marginOf,
} from "@/modules/catalog/margin";
import {
  getProduct,
  listCategories,
  listStockAdjustments,
  type OfferView,
} from "@/modules/catalog/service";
import {
  findActiveBranchForUser,
  listBranchesForMerchant,
} from "@/modules/branches/service";
import { requireMerchantContext } from "@/modules/identity/guards";
import { getMerchantProfile } from "@/modules/merchant/service";
import { ROUTES } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Producto",
  description: "Ficha del producto y oferta por sucursal.",
};

type Params = Promise<{ id: string }>;
type Search = Promise<{ error?: string; sucursal?: string }>;

export default function ProductoPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Search;
}) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <DetailContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function DetailContent({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Search;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const { merchantId, userId } = await requireMerchantContext();
  const db = getDb();
  const [product, categories, profile] = await Promise.all([
    getProduct(db, merchantId, id),
    listCategories(db, merchantId),
    getMerchantProfile(db, merchantId),
  ]);
  if (!product) notFound();
  const active = await findActiveBranchForUser(db, userId, merchantId);
  const branches = await listBranchesForMerchant(db, merchantId, active.id, {
    includeDisabled: false,
  });
  const assigned = new Set(product.offers.map((offer) => offer.branchId));
  const missing = branches.filter((branch) => !assigned.has(branch.id));
  const error = catalogErrorMessage(query.error);
  const histories = await Promise.all(
    product.offers.map(async (offer) => ({
      branchId: offer.branchId,
      rows:
        (await listStockAdjustments(
          db,
          merchantId,
          product.id,
          offer.branchId,
        )) ?? [],
    })),
  );
  const historyOf = new Map(
    histories.map((item) => [item.branchId, item.rows]),
  );
  const branchPanels = [
    ...product.offers.map((offer) => ({
      id: offer.branchId,
      name: offer.branchName,
      offer: <OfferForm productId={product.id} offer={offer} />,
      inventory: offer.trackStock ? (
        <InventoryCard
          productId={product.id}
          offer={offer}
          history={historyOf.get(offer.branchId) ?? []}
        />
      ) : null,
    })),
    ...missing.map((branch) => ({
      id: branch.id,
      name: branch.name,
      offer: (
        <form action={assignBranchAction} className="flex flex-col gap-3">
          <input type="hidden" name="productId" value={product.id} />
          <input type="hidden" name="branchId" value={branch.id} />
          <p className="text-base text-muted-foreground">
            Este producto aún no se vende en esta sucursal.
          </p>
          <Button type="submit" variant="secondary" size="md">
            Vender en {branch.name}
          </Button>
        </form>
      ),
      inventory: null,
    })),
  ];
  const initialBranchId =
    branchPanels.find((branch) => branch.id === query.sucursal)?.id ??
    branchPanels.find((branch) => branch.id === active.id)?.id ??
    branchPanels[0]?.id ??
    "";

  return (
    <CatalogFrame
      current="productos"
      workspaceHeader={
        <AdminContextHeader
          merchantName={profile?.name ?? "Tu comercio"}
          branchName={active.name}
          desde={`${ROUTES.products}/${product.id}`}
          backHref={ROUTES.products}
          backLabel="Volver a productos"
        />
      }
    >
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 xl:mb-4">
        <h1 className="text-2xl font-bold text-foreground xl:text-3xl">
          {product.name}
        </h1>
        <ContextSwitches
          merchantName={profile?.name ?? "Tu comercio"}
          branchName={active.name}
          desde={`${ROUTES.products}/${product.id}`}
          compact
          className="hidden max-w-[35rem] xl:flex"
        />
      </header>
      <CatalogTabs
        current="productos"
        className="mt-4 hidden shrink-0 md:block"
      />
      <div
        data-product-detail
        className="flex flex-col gap-6 py-4 md:gap-8 lg:grid lg:grid-cols-2 lg:items-start"
      >
        <UnsavedProductGuard />
        <div className="flex flex-col gap-5 rounded-lg border border-border bg-surface p-4 [&_label]:font-bold md:p-6">
          <h2 className="text-xl font-bold">Datos generales</h2>
          {product.archivedAt ? (
            <Notice tone="warning" label="Archivado">
              No aparece en el catálogo ni se puede vender. Puedes restaurarlo.
            </Notice>
          ) : null}
          {error ? (
            <Notice tone="error" label="No se guardó">
              {error}
            </Notice>
          ) : null}

          <div className="flex flex-col gap-5 xl:grid xl:grid-cols-2 xl:items-start">
            {product.photoObjectKey ? (
              // La foto es del producto: las sucursales no tienen una copia propia.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={`/api/productos/${product.id}/foto`}
                alt=""
                className="h-40 w-full rounded-lg object-cover md:h-56 xl:h-48"
              />
            ) : (
              <div
                className="flex h-32 items-center justify-center rounded-lg bg-canvas text-muted-foreground md:h-56 xl:h-48"
                role="img"
                aria-label="Sin foto de producto"
              >
                <ImageIcon aria-hidden="true" className="size-10" />
              </div>
            )}

            <ProductPhotoForm
              productId={product.id}
              action={uploadPhotoAction}
            />
          </div>

          <div className="[&_button]:text-lg [&_button]:font-bold">
            <ProductForm
              action={updateProductAction}
              error={null}
              productId={product.id}
              submitLabel="Guardar ficha"
              categories={categories.map((category) => category.name)}
              defaults={{
                name: product.name,
                category: product.category,
                description: product.description ?? "",
                price: centsToInputValue(product.basePriceCents),
                cost:
                  product.costCents == null
                    ? ""
                    : centsToInputValue(product.costCents),
                kind: product.kind,
              }}
            />
          </div>

          <form action={archiveProductAction}>
            <input type="hidden" name="productId" value={product.id} />
            <input
              type="hidden"
              name="archived"
              value={product.archivedAt ? "false" : "true"}
            />
            <Button type="submit" variant="outline" size="md">
              {product.archivedAt ? "Restaurar producto" : "Archivar producto"}
            </Button>
          </form>
        </div>

        <BranchDetail
          key={initialBranchId}
          branches={branchPanels}
          initialBranchId={initialBranchId}
        />
      </div>
    </CatalogFrame>
  );
}

function OfferForm({
  productId,
  offer,
}: {
  productId: string;
  offer: OfferView;
}) {
  const margin = marginOf(offer.effectivePriceCents, offer.costCents);
  return (
    <div className="flex flex-col gap-4">
      <header className="flex items-center justify-between gap-3">
        <h3 className="text-lg font-bold">Oferta en {offer.branchName}</h3>
        <p className="text-sm tabular-nums text-muted-foreground">
          Cobra {formatMxn(offer.effectivePriceCents)}
        </p>
      </header>
      <MarginSummary
        branchName={offer.branchName}
        costCents={offer.costCents}
        margin={margin}
      />
      <p className="text-sm text-muted-foreground">
        {offer.availability === "sold_out"
          ? "Agotado manualmente"
          : offer.trackStock
            ? (offer.quantityOnHand ?? 0) - offer.quantityReserved === 0
              ? "Agotado por existencias"
              : "Disponible por existencias"
            : "Sin conteo"}
      </p>
      <form
        id={`oferta-${offer.branchId}`}
        data-unsaved-product
        action={updateOfferAction}
        className="flex flex-col gap-4"
      >
        <input type="hidden" name="productId" value={productId} />
        <input type="hidden" name="branchId" value={offer.branchId} />
        <label className="flex flex-col gap-2 text-base font-bold">
          Disponibilidad manual
          <select
            name="availability"
            defaultValue={offer.availability}
            className="h-12 rounded-md border border-border bg-canvas px-3 font-normal"
          >
            <option value="available">Disponible</option>
            <option value="sold_out">Agotado</option>
          </select>
        </label>
        <OfferPriceFields priceCentsOverride={offer.priceCentsOverride} />
        <label className="flex min-h-11 items-center gap-3 text-base font-semibold">
          <input
            type="checkbox"
            name="trackStock"
            className="size-5 shrink-0 accent-primary"
            defaultChecked={offer.trackStock}
          />
          Contar unidades
        </label>
        <label className="flex min-h-11 items-center gap-3 text-base font-semibold">
          <input
            type="checkbox"
            name="visiblePublicly"
            className="size-5 shrink-0 accent-primary"
            defaultChecked={offer.visiblePublicly}
          />
          Visible en el menú público
        </label>
        <p className="text-sm text-muted-foreground">
          Solo aparece en el menú público si esta sucursal está publicada.
        </p>
        <Button type="submit" size="lg" className="text-lg font-bold">
          Guardar oferta
        </Button>
      </form>

      <form action={unassignBranchAction}>
        <input type="hidden" name="productId" value={productId} />
        <input type="hidden" name="branchId" value={offer.branchId} />
        <Button type="submit" variant="ghost" size="md">
          Quitar de {offer.branchName}
        </Button>
      </form>
    </div>
  );
}

/**
 * Margen de la sucursal. El costo es del producto, pero el precio es de la
 * oferta: la misma mercancía puede rendir distinto en cada sucursal.
 *
 * Sin costo no se muestra un margen en cero (sería falso), solo la invitación
 * a capturarlo.
 */
function MarginSummary({
  branchName,
  costCents,
  margin,
}: {
  branchName: string;
  costCents: number | null;
  margin: ReturnType<typeof marginOf>;
}) {
  if (costCents == null || margin == null) {
    return (
      <p className="text-sm text-muted-foreground">
        Agrega el costo del producto para ver el margen de {branchName}.
      </p>
    );
  }
  const loss = isLoss(margin.marginCents);
  return (
    <div className="flex flex-col gap-1">
      <dl className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm tabular-nums">
        <dt className="text-muted-foreground">Precio de compra</dt>
        <dd className="font-semibold text-foreground">
          {formatMxn(costCents)}
        </dd>
        <dt className="text-muted-foreground">Margen</dt>
        <dd
          className={
            loss
              ? "font-semibold text-status-warning"
              : "font-semibold text-foreground"
          }
        >
          {formatMxn(margin.marginCents)}
          {margin.marginPercent != null
            ? ` (${formatMarginPercent(margin.marginPercent)})`
            : ""}
        </dd>
      </dl>
      {loss ? (
        <p className="text-sm text-status-warning">
          El precio de compra es mayor que el de venta en {branchName}.
        </p>
      ) : null}
    </div>
  );
}

function InventoryCard({
  productId,
  offer,
  history,
}: {
  productId: string;
  offer: OfferView;
  history: {
    id: string;
    delta: number;
    quantityAfter: number;
    reason: string;
  }[];
}) {
  return (
    <form
      id={`existencias-${offer.branchId}`}
      data-unsaved-product
      action={adjustStockAction}
      className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4"
    >
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="branchId" value={offer.branchId} />
      <h3 className="text-xl font-bold">Inventario · {offer.branchName}</h3>
      <p className="rounded-md bg-primary-soft p-3 text-lg font-bold text-teal-700">
        {offer.quantityOnHand ?? 0} unidades físicas · {offer.quantityReserved}{" "}
        reservadas · {(offer.quantityOnHand ?? 0) - offer.quantityReserved}{" "}
        disponibles
      </p>
      <TextField
        label="Ajuste"
        name="delta"
        inputMode="numeric"
        placeholder="5 o -1"
        hint="Suma o resta unidades."
      />
      <TextField label="Motivo" name="reason" required />
      <Button
        type="submit"
        variant="outline"
        size="lg"
        className="border-primary text-lg font-bold text-primary"
      >
        Ajustar cantidad
      </Button>
      <div className="border-t border-border pt-4">
        <h4 className="mb-2 text-base font-bold text-muted-foreground">
          Historial reciente
        </h4>
        {history.length > 0 ? (
          <ul className="flex flex-col gap-2 text-base">
            {history.map((row) => (
              <li
                key={row.id}
                className="rounded-md bg-secondary px-3 py-2 text-foreground"
              >
                {row.delta > 0 ? `+${row.delta}` : row.delta} · quedó{" "}
                {row.quantityAfter} · {row.reason}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-base text-muted-foreground">
            Aún no hay ajustes de inventario.
          </p>
        )}
      </div>
    </form>
  );
}

function DetailSkeleton() {
  return (
    <AppShell>
      <div className="flex flex-col gap-4 py-4" aria-hidden="true">
        <Skeleton className="h-40 rounded-lg" />
        <Skeleton className="h-14 rounded-button" />
      </div>
    </AppShell>
  );
}
