import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Eye } from "lucide-react";
import { getDb } from "@/adapters/db/client";
import { CatalogShell } from "@/components/catalog/catalog-shell";
import { CatalogFrame } from "@/components/catalog/catalog-frame";
import { CatalogTabs } from "@/components/catalog/catalog-tabs";
import { FestiveMenuSwitch } from "@/components/menu/festive-menu-switch";
import { MenuLinkQr } from "@/components/menu/menu-link-qr";
import { MenuBranchSelector } from "@/components/menu/menu-branch-selector";
import { BusinessSavedNotice } from "@/components/menu/business-saved-notice";
import { AdminContextHeader } from "@/components/merchant/admin-context-header";
import { ContextSwitches } from "@/components/home/context-switches";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";
import { TextField } from "@/components/ui/text-field";
import { getPublicConfig } from "@/lib/config/public-env";
import { menuPreviewPath, publicMenuPath, ROUTES } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { requireMerchantContext } from "@/modules/identity/guards";
import { findActiveBranchForUser } from "@/modules/branches/service";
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
  invalid_order_settings:
    "Revisa los importes, las opciones de pago, las instrucciones y el tiempo de apartado (de 16 minutos a 30 días).",
  not_found: "No encontramos esa sucursal.",
};

type Search = Promise<{ error?: string; sucursal?: string; guardado?: string }>;

export default function MenuDeskPage({
  searchParams,
}: {
  searchParams: Search;
}) {
  return (
    <Suspense
      fallback={
        <CatalogShell title="Menú público" backHref={ROUTES.products}>
          <DeskSkeleton />
        </CatalogShell>
      }
    >
      <Desk searchParams={searchParams} />
    </Suspense>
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
  const { merchantId, userId } = await requireMerchantContext();
  const query = await searchParams;
  const db = getDb();
  const [desk, active] = await Promise.all([
    getMenuDesk(db, merchantId),
    findActiveBranchForUser(db, userId, merchantId),
  ]);
  if (!desk) return null;
  const labels = catalogLabels(desk.catalogKind);
  const url = `${getPublicConfig().appUrl.replace(/\/$/, "")}${publicMenuPath(desk.publicCode)}`;
  const error = query.error ? ERRORS[query.error] : null;
  const initialBranchId =
    desk.branches.find((branch) => branch.id === query.sucursal)?.id ??
    desk.branches.find((branch) => branch.id === active.id)?.id ??
    desk.branches[0]?.id ??
    "";

  return (
    <CatalogFrame
      current="menu"
      workspaceHeader={
        <AdminContextHeader
          merchantName={desk.merchantName}
          branchName={active.name}
          desde={ROUTES.menuDesk}
          backHref={ROUTES.products}
          backLabel="Volver a productos"
        />
      }
    >
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 xl:mb-4">
        <h1 className="text-2xl font-bold text-foreground xl:text-3xl">
          Menú público
        </h1>
        <ContextSwitches
          merchantName={desk.merchantName}
          branchName={active.name}
          desde={ROUTES.menuDesk}
          compact
          className="hidden max-w-[35rem] xl:flex"
        />
      </header>
      <CatalogTabs current="menu" className="mt-4 hidden shrink-0 md:block" />
      <div className="flex w-full flex-col gap-6 py-4 md:gap-8">
        {error ? (
          <Notice tone="error" label="No se guardó">
            {error}
          </Notice>
        ) : null}
        <div className="grid gap-6 md:gap-8 lg:grid-cols-2 lg:items-start xl:items-stretch">
          <section className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4 md:p-6">
            <h2 className="text-xl font-bold">Enlace del negocio</h2>
            <p className="text-base text-muted-foreground">
              Comparte tu menú para que tus clientes lo consulten.
            </p>
            <MenuLinkQr url={url} />
          </section>

          <form
            action={saveMenuBusinessAction}
            className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4 md:p-6"
          >
            <h2 className="text-xl font-bold">Configuración general</h2>
            {query.guardado === "negocio" && !error ? (
              <BusinessSavedNotice />
            ) : null}
            <label className="flex flex-col gap-2 text-base font-bold">
              Cómo se presenta
              <select
                name="catalogKind"
                defaultValue={desk.catalogKind}
                className="h-12 rounded-md border border-border bg-surface px-3 font-normal"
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
              labelClassName="font-bold"
            />
            <TextField
              label="Anticipo sugerido (%)"
              name="suggestedDepositPercent"
              inputMode="numeric"
              defaultValue={String(desk.suggestedDepositPercent)}
              hint="Porcentaje informativo entre 0 y 100."
            />
            <TextField
              label="Costo de entrega a domicilio (MXN)"
              name="deliveryFee"
              type="number"
              inputMode="decimal"
              min="0"
              max="9999999.99"
              step="0.01"
              required
              defaultValue={(desk.deliveryFeeCents / 100).toFixed(2)}
              hint="Se suma al elegir entrega a domicilio."
            />
            <Button
              type="submit"
              size="md"
              className="w-full text-lg font-bold xl:w-auto xl:self-start xl:px-8"
            >
              Guardar negocio
            </Button>
          </form>
        </div>

        <FestiveMenuSwitch initialEnabled={desk.festiveEnabled} />

        <MenuBranchSelector
          key={initialBranchId}
          initialBranchId={initialBranchId}
          branches={desk.branches.map((branch) => ({
            id: branch.id,
            name: branch.name,
            content: (
              <form
                action={saveBranchPublicationAction}
                className="flex flex-col gap-4 border-t border-border pt-4"
              >
                <input type="hidden" name="branchId" value={branch.id} />
                <h3 className="text-lg font-bold">
                  {branch.name}
                  {branch.disabled ? " · deshabilitada" : ""}
                </h3>
                <p
                  className={cn(
                    "w-fit rounded-full px-3 py-1 text-sm font-bold",
                    branch.disabled || !branch.published
                      ? "bg-muted text-muted-foreground"
                      : branch.ordersPaused
                        ? "bg-status-warning-soft text-status-warning"
                        : "bg-status-success-soft text-status-success",
                  )}
                >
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
                    <div className="grid gap-4 xl:grid-cols-2">
                      <TextField
                        label="Dirección"
                        name="address"
                        defaultValue={branch.address ?? ""}
                        hint="La ve el cliente al elegir sucursal."
                        labelClassName="font-bold"
                      />
                      <TextField
                        label="WhatsApp de la sucursal"
                        name="whatsappPhone"
                        inputMode="tel"
                        defaultValue={branch.whatsappPhone ?? ""}
                        hint="10 dígitos. Si lo dejas vacío, se usa el del negocio."
                        labelClassName="font-bold"
                      />
                    </div>
                    <label className="flex min-h-11 items-center gap-3 text-base font-semibold">
                      <input
                        type="checkbox"
                        name="published"
                        className="size-5 shrink-0 accent-primary"
                        defaultChecked={branch.published}
                      />
                      {labels.publish}
                    </label>
                    <label className="flex min-h-11 items-center gap-3 text-base font-semibold">
                      <input
                        type="checkbox"
                        name="ordersPaused"
                        className="size-5 shrink-0 accent-primary"
                        defaultChecked={branch.ordersPaused}
                      />
                      Pausar pedidos nuevos
                    </label>
                    <fieldset className="flex flex-col gap-2">
                      <legend className="font-bold">
                        Opciones para esta sucursal
                      </legend>
                      {(
                        [
                          [
                            "menuDeliveryEnabled",
                            "Entrega a domicilio",
                            branch.menuDeliveryEnabled,
                          ],
                          [
                            "menuCodiEnabled",
                            "Pago con CoDi",
                            branch.menuCodiEnabled,
                          ],
                          [
                            "menuCashEnabled",
                            "Pago en efectivo",
                            branch.menuCashEnabled,
                          ],
                          [
                            "menuTransferEnabled",
                            "Pago por transferencia",
                            branch.menuTransferEnabled,
                          ],
                        ] as const
                      ).map(([name, label, checked]) => (
                        <label
                          key={name}
                          className="flex min-h-11 items-center gap-3 font-semibold"
                        >
                          <input
                            type="checkbox"
                            name={name}
                            defaultChecked={checked}
                            className="size-5 accent-primary"
                          />
                          {label}
                        </label>
                      ))}
                    </fieldset>
                    <div className="flex flex-col gap-2">
                      <label
                        htmlFor={`transfer-${branch.id}`}
                        className="font-semibold"
                      >
                        Instrucciones de transferencia
                      </label>
                      <textarea
                        id={`transfer-${branch.id}`}
                        name="menuTransferInstructions"
                        rows={4}
                        defaultValue={branch.menuTransferInstructions ?? ""}
                        maxLength={1000}
                        aria-describedby={`transfer-hint-${branch.id}`}
                        className="w-full rounded-md border border-border bg-surface px-4 py-3 text-base text-foreground"
                      />
                      <p
                        id={`transfer-hint-${branch.id}`}
                        className="text-sm text-muted-foreground"
                      >
                        Obligatorias para ofrecer transferencia; las verá el
                        cliente.
                      </p>
                    </div>
                    <TextField
                      label="Tiempo de apartado"
                      name="menuReservationDuration"
                      type="number"
                      min="1"
                      max="43200"
                      step="1"
                      required
                      defaultValue={
                        branch.menuReservationMinutes % 1440 === 0
                          ? branch.menuReservationMinutes / 1440
                          : branch.menuReservationMinutes % 60 === 0
                            ? branch.menuReservationMinutes / 60
                            : branch.menuReservationMinutes
                      }
                      hint="Entre 16 minutos y 30 días para confirmar pedidos con pago manual."
                    />
                    <label className="flex flex-col gap-2 font-semibold">
                      Unidad de tiempo
                      <select
                        name="menuReservationUnit"
                        defaultValue={
                          branch.menuReservationMinutes % 1440 === 0
                            ? "days"
                            : branch.menuReservationMinutes % 60 === 0
                              ? "hours"
                              : "minutes"
                        }
                        className="h-12 rounded-md border border-border bg-surface px-3 font-normal"
                      >
                        <option value="minutes">Minutos</option>
                        <option value="hours">Horas</option>
                        <option value="days">Días</option>
                      </select>
                    </label>
                    <Button
                      type="submit"
                      size="md"
                      className="w-full text-lg font-bold xl:w-auto xl:self-start xl:px-8"
                    >
                      Guardar sucursal
                    </Button>
                    <Link
                      href={menuPreviewPath(branch.id)}
                      className="flex min-h-12 items-center justify-center gap-2 rounded-button border border-primary text-base font-bold text-primary hover:bg-muted xl:self-start xl:px-6"
                    >
                      <Eye aria-hidden="true" className="size-5" />
                      Vista previa
                    </Link>
                  </>
                )}
              </form>
            ),
          }))}
        />
      </div>
    </CatalogFrame>
  );
}
