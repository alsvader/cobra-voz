import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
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
import { ProductForm } from "@/components/catalog/product-form";
import { AppShell } from "@/components/ui/app-shell";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { TextField } from "@/components/ui/text-field";
import { centsToInputValue, formatMxn } from "@/modules/charges/amount";
import {
  getProduct,
  listStockAdjustments,
  type OfferView,
} from "@/modules/catalog/service";
import {
  findActiveBranchForUser,
  listBranchesForMerchant,
} from "@/modules/branches/service";
import { requireMerchantContext } from "@/modules/identity/guards";
import { ROUTES } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Producto",
  description: "Ficha del producto y oferta por sucursal.",
};

type Params = Promise<{ id: string }>;
type Search = Promise<{ error?: string }>;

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
  const product = await getProduct(db, merchantId, id);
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

  return (
    <AppShell
      header={
        <PageHeader
          title={product.name}
          backHref={ROUTES.products}
          backLabel="Volver a productos"
        />
      }
    >
      <div className="flex flex-col gap-8 py-4">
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

        {product.photoObjectKey ? (
          // La foto es del producto: las sucursales no tienen una copia propia.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={`/api/productos/${product.id}/foto`}
            alt=""
            className="h-40 w-full rounded-lg object-cover"
          />
        ) : null}

        <form action={uploadPhotoAction} className="flex flex-col gap-3">
          <input type="hidden" name="productId" value={product.id} />
          <label className="flex flex-col gap-2 text-base font-semibold">
            Foto
            <input
              type="file"
              name="photo"
              accept="image/jpeg,image/png,image/webp"
              className="text-sm font-normal"
            />
          </label>
          <p className="text-sm text-muted-foreground">
            Opcional. Al cambiarla, se ve igual en todas las sucursales.
          </p>
          <Button type="submit" variant="outline" size="md">
            Guardar foto
          </Button>
        </form>

        <ProductForm
          action={updateProductAction}
          error={null}
          productId={product.id}
          submitLabel="Guardar ficha"
          defaults={{
            name: product.name,
            category: product.category,
            description: product.description ?? "",
            price: centsToInputValue(product.basePriceCents),
            kind: product.kind,
          }}
        />

        <section className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold">Sucursales</h2>
          <p className="text-sm text-muted-foreground">
            El precio, el agotado y el conteo son de cada local. La ficha de
            arriba se comparte.
          </p>
          {missing.map((branch) => (
            <form key={branch.id} action={assignBranchAction}>
              <input type="hidden" name="productId" value={product.id} />
              <input type="hidden" name="branchId" value={branch.id} />
              <Button type="submit" variant="secondary" size="md">
                Vender en {branch.name}
              </Button>
            </form>
          ))}
          {product.offers.map((offer) => (
            <OfferCard
              key={offer.id}
              productId={product.id}
              offer={offer}
              history={historyOf.get(offer.branchId) ?? []}
            />
          ))}
        </section>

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
    </AppShell>
  );
}

function OfferCard({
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
    <article className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4">
      <header className="flex items-center justify-between gap-3">
        <h3 className="text-base font-semibold">{offer.branchName}</h3>
        <p className="text-sm tabular-nums text-muted-foreground">
          Cobra {formatMxn(offer.effectivePriceCents)}
        </p>
      </header>
      <form action={updateOfferAction} className="flex flex-col gap-4">
        <input type="hidden" name="productId" value={productId} />
        <input type="hidden" name="branchId" value={offer.branchId} />
        <label className="flex flex-col gap-2 text-sm font-semibold">
          Disponibilidad
          <select
            name="availability"
            defaultValue={offer.availability}
            className="h-12 rounded-md border border-border bg-canvas px-3 font-normal"
          >
            <option value="available">Disponible</option>
            <option value="sold_out">Agotado</option>
          </select>
        </label>
        <label className="flex min-h-11 items-center gap-3 text-sm font-semibold">
          <input
            type="checkbox"
            name="useBasePrice"
            defaultChecked={offer.priceCentsOverride == null}
          />
          Usar el precio base
        </label>
        <TextField
          label="Precio de esta sucursal"
          name="price"
          inputMode="decimal"
          defaultValue={
            offer.priceCentsOverride == null
              ? ""
              : centsToInputValue(offer.priceCentsOverride)
          }
          hint="Solo si no usas el precio base."
        />
        <label className="flex min-h-11 items-center gap-3 text-sm font-semibold">
          <input
            type="checkbox"
            name="trackStock"
            defaultChecked={offer.trackStock}
          />
          Contar unidades
        </label>
        <label className="flex min-h-11 items-center gap-3 text-sm font-semibold">
          <input
            type="checkbox"
            name="visiblePublicly"
            defaultChecked={offer.visiblePublicly}
          />
          Visible en el menú público
        </label>
        <p className="text-sm text-muted-foreground">
          El menú todavía no se publica. Esta opción queda guardada para cuando
          se abra.
        </p>
        <Button type="submit" size="md">
          Guardar oferta
        </Button>
      </form>

      {offer.trackStock ? (
        <form action={adjustStockAction} className="flex flex-col gap-3">
          <input type="hidden" name="productId" value={productId} />
          <input type="hidden" name="branchId" value={offer.branchId} />
          <p className="text-sm text-muted-foreground">
            Hay {offer.quantityOnHand ?? 0} en existencia
            {offer.quantityReserved > 0
              ? ` y ${offer.quantityReserved} apartadas`
              : ""}
            .
          </p>
          <TextField
            label="Ajuste"
            name="delta"
            inputMode="numeric"
            placeholder="5 o -1"
            hint="Suma o resta unidades."
          />
          <TextField label="Motivo" name="reason" required />
          <Button type="submit" variant="outline" size="md">
            Ajustar cantidad
          </Button>
          {history.length > 0 ? (
            <ul className="flex flex-col gap-2 text-sm">
              {history.map((row) => (
                <li key={row.id} className="text-muted-foreground">
                  {row.delta > 0 ? `+${row.delta}` : row.delta} · quedó{" "}
                  {row.quantityAfter} · {row.reason}
                </li>
              ))}
            </ul>
          ) : null}
        </form>
      ) : null}

      <form action={unassignBranchAction}>
        <input type="hidden" name="productId" value={productId} />
        <input type="hidden" name="branchId" value={offer.branchId} />
        <Button type="submit" variant="ghost" size="md">
          Quitar de {offer.branchName}
        </Button>
      </form>
    </article>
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
