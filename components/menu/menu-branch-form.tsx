"use client";

import { useActionState, useEffect, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { TextField } from "@/components/ui/text-field";
import { menuErrorMessage } from "./menu-error-messages";
import { INITIAL_MENU_SAVE_STATE, type MenuSaveState } from "./menu-save-state";

export type MenuBranchValues = {
  id: string;
  address: string | null;
  whatsappPhone: string | null;
  published: boolean;
  ordersPaused: boolean;
  disabled: boolean;
  menuDeliveryEnabled: boolean;
  menuCodiEnabled: boolean;
  menuCashEnabled: boolean;
  menuTransferEnabled: boolean;
  menuTransferInstructions: string | null;
  menuReservationMinutes: number;
};

const PAYMENT_OPTIONS = [
  ["menuDeliveryEnabled", "Entrega a domicilio"],
  ["menuCodiEnabled", "Pago con CoDi"],
  ["menuCashEnabled", "Pago en efectivo"],
  ["menuTransferEnabled", "Pago por transferencia"],
] as const;

/** Minutos guardados → número y unidad que espera el formulario. */
function reservationFields(minutes: number) {
  if (minutes % 1440 === 0) return { duration: minutes / 1440, unit: "days" };
  if (minutes % 60 === 0) return { duration: minutes / 60, unit: "hours" };
  return { duration: minutes, unit: "minutes" };
}

/**
 * Publicación y opciones de pedido de una sucursal. Como el formulario del
 * negocio, el aviso vive en el estado: recargar no repite uno ya resuelto.
 */
export function MenuBranchForm({
  branch,
  labels,
  previewHref,
  header,
  action,
}: {
  branch: MenuBranchValues;
  labels: { publish: string };
  previewHref: string;
  /** Nombre y estado de la sucursal; van dentro del formulario, como antes. */
  header?: ReactNode;
  action: (
    previous: MenuSaveState,
    formData: FormData,
  ) => Promise<MenuSaveState>;
}) {
  const [state, submit, pending] = useActionState(
    action,
    INITIAL_MENU_SAVE_STATE,
  );
  const router = useRouter();
  const error = menuErrorMessage(state.error);
  const { duration, unit } = reservationFields(branch.menuReservationMinutes);

  useEffect(() => {
    // Refresca el estado publicado y la vista previa sin salir de pantalla.
    if (state.revision > 0 && state.saved) router.refresh();
  }, [state.revision, state.saved, router]);

  return (
    <form
      action={submit}
      className="flex flex-col gap-4 border-t border-border pt-4"
    >
      <input type="hidden" name="branchId" value={branch.id} />
      {header}
      {state.saved && !error ? (
        <Notice tone="success" label="Sucursal guardada">
          Los cambios de la sucursal se guardaron correctamente.
        </Notice>
      ) : null}
      {error ? (
        <Notice tone="error" label="No se guardó">
          {error}
        </Notice>
      ) : null}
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
      {branch.disabled ? (
        <p className="text-sm text-muted-foreground">
          Una sucursal deshabilitada no se publica.
        </p>
      ) : (
        <>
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
            <legend className="font-bold">Opciones para esta sucursal</legend>
            {PAYMENT_OPTIONS.map(([name, label]) => (
              <label
                key={name}
                className="flex min-h-11 items-center gap-3 font-semibold"
              >
                <input
                  type="checkbox"
                  name={name}
                  defaultChecked={branch[name]}
                  className="size-5 accent-primary"
                />
                {label}
              </label>
            ))}
          </fieldset>
          <div className="flex flex-col gap-2">
            <label htmlFor={`transfer-${branch.id}`} className="font-semibold">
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
              Obligatorias para ofrecer transferencia; las verá el cliente.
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
            defaultValue={duration}
            hint="Entre 16 minutos y 30 días para confirmar pedidos con pago manual."
          />
          <label className="flex flex-col gap-2 font-semibold">
            Unidad de tiempo
            <select
              name="menuReservationUnit"
              defaultValue={unit}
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
            disabled={pending}
            className="w-full text-lg font-bold xl:w-auto xl:self-start xl:px-8"
          >
            {pending ? "Guardando…" : "Guardar sucursal"}
          </Button>
          <Link
            href={previewHref}
            className="flex min-h-12 items-center justify-center gap-2 rounded-button border border-primary text-base font-bold text-primary hover:bg-muted xl:self-start xl:px-6"
          >
            <Eye aria-hidden="true" className="size-5" />
            Vista previa
          </Link>
        </>
      )}
    </form>
  );
}
