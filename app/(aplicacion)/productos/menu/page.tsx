import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getDb } from "@/adapters/db/client";
import { CatalogShell } from "@/components/catalog/catalog-shell";
import { MenuLinkQr } from "@/components/menu/menu-link-qr";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";
import { TextField } from "@/components/ui/text-field";
import { getPublicConfig } from "@/lib/config/public-env";
import { menuPreviewPath, publicMenuPath, ROUTES } from "@/lib/routes";
import { requireMerchantContext } from "@/modules/identity/guards";
import { catalogLabels } from "@/modules/menu/labels";
import { getMenuDesk } from "@/modules/menu/service";
import { saveBranchPublicationAction, saveMenuBusinessAction } from "./actions";

export const metadata: Metadata = {
  title: "Menú público",
  description: "Enlace, QR y sucursales que publican su oferta.",
};

const ERRORS: Record<string, string> = {
  invalid_phone: "Escribe un WhatsApp de 10 dígitos, o déjalo vacío.",
  invalid_address: "La dirección necesita entre 2 y 160 caracteres.",
  invalid_kind: "Elige menú o catálogo.",
  not_found: "No encontramos esa sucursal.",
};

type Search = Promise<{ error?: string }>;

export default function MenuDeskPage({
  searchParams,
}: {
  searchParams: Search;
}) {
  return (
    <CatalogShell title="Menú público" backHref={ROUTES.products}>
      <Suspense fallback={<DeskSkeleton />}>
        <Desk searchParams={searchParams} />
      </Suspense>
    </CatalogShell>
  );
}

function DeskSkeleton() {
  return (
    <div className="flex flex-col gap-4 py-4">
      <Skeleton className="h-52 rounded-lg" />
      <Skeleton className="h-40 rounded-lg" />
    </div>
  );
}

async function Desk({ searchParams }: { searchParams: Search }) {
  const { merchantId } = await requireMerchantContext();
  const query = await searchParams;
  const desk = await getMenuDesk(getDb(), merchantId);
  if (!desk) return null;
  const labels = catalogLabels(desk.catalogKind);
  const url = `${getPublicConfig().appUrl.replace(/\/$/, "")}${publicMenuPath(desk.publicCode)}`;
  const error = query.error ? ERRORS[query.error] : null;

  return (
    <div className="flex flex-col gap-8 py-4">
      {error ? (
        <Notice tone="error" label="No se guardó">
          {error}
        </Notice>
      ) : null}
      <div className="grid gap-8 lg:grid-cols-2 lg:items-start">
      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold">Un enlace para el negocio</h2>
        <MenuLinkQr url={url} />
      </section>

      <form action={saveMenuBusinessAction} className="flex flex-col gap-4">
        <label className="flex flex-col gap-2 text-sm font-semibold">
          Cómo se presenta
          <select
            name="catalogKind"
            defaultValue={desk.catalogKind}
            className="h-12 rounded-md border border-border bg-canvas px-3 font-normal"
          >
            <option value="menu">Menú · comandas</option>
            <option value="catalog">Catálogo · pedidos</option>
          </select>
        </label>
        <TextField
          label="WhatsApp del negocio"
          name="whatsappPhone"
          inputMode="tel"
          defaultValue={desk.whatsappPhone ?? ""}
          hint="10 dígitos. Se usa si la sucursal no tiene el suyo."
        />
        <Button type="submit" size="md">
          Guardar negocio
        </Button>
      </form>
      </div>

      <section className="flex flex-col gap-6">
        <h2 className="text-lg font-semibold">Sucursales</h2>
        {desk.branches.map((branch) => (
          <form
            key={branch.id}
            action={saveBranchPublicationAction}
            className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4"
          >
            <input type="hidden" name="branchId" value={branch.id} />
            <h3 className="font-semibold">
              {branch.name}
              {branch.disabled ? " · deshabilitada" : ""}
            </h3>
            <p className="text-sm font-semibold text-ink-500">
              {branch.disabled
                ? "Sin publicar"
                : branch.published
                  ? branch.ordersPaused
                    ? "Pausado"
                    : "Publicado"
                  : "Sin publicar"}
            </p>
            {branch.disabled ? (
              <p className="text-sm text-muted-foreground">
                Una sucursal deshabilitada no se publica.
              </p>
            ) : (
              <>
                <TextField
                  label="Dirección"
                  name="address"
                  defaultValue={branch.address ?? ""}
                  hint="La ve el cliente al elegir sucursal."
                />
                <TextField
                  label="WhatsApp de la sucursal"
                  name="whatsappPhone"
                  inputMode="tel"
                  defaultValue={branch.whatsappPhone ?? ""}
                  hint="10 dígitos. Si lo dejas vacío, se usa el del negocio."
                />
                <label className="flex min-h-11 items-center gap-3 text-sm font-semibold">
                  <input
                    type="checkbox"
                    name="published"
                    defaultChecked={branch.published}
                  />
                  {labels.publish}
                </label>
                <label className="flex min-h-11 items-center gap-3 text-sm font-semibold">
                  <input
                    type="checkbox"
                    name="ordersPaused"
                    defaultChecked={branch.ordersPaused}
                  />
                  Pausar pedidos nuevos
                </label>
                <Button type="submit" size="md">
                  Guardar sucursal
                </Button>
                <Link
                  href={menuPreviewPath(branch.id)}
                  className="text-sm font-semibold text-teal-700 underline-offset-4 hover:underline"
                >
                  Vista previa
                </Link>
              </>
            )}
          </form>
        ))}
      </section>
    </div>
  );
}
