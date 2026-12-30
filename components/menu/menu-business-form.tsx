"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { TextField } from "@/components/ui/text-field";
import { menuErrorMessage } from "./menu-error-messages";
import { INITIAL_MENU_SAVE_STATE, type MenuSaveState } from "./menu-save-state";

export type MenuBusinessValues = {
  whatsappPhone: string | null;
  catalogKind: "menu" | "catalog";
  suggestedDepositPercent: number;
  deliveryFeeCents: number;
};

/**
 * Configuración general del negocio. Los avisos viven en el estado del
 * formulario, no en la URL: recargar no repite un mensaje ya resuelto.
 */
export function MenuBusinessForm({
  values,
  action,
}: {
  values: MenuBusinessValues;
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

  useEffect(() => {
    // Refresca los datos del servidor (QR, enlace y estado publicado) sin
    // mover al comerciante de pantalla ni perder lo que escribió.
    if (state.revision > 0 && state.saved) router.refresh();
  }, [state.revision, state.saved, router]);

  return (
    <form
      action={submit}
      className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4 md:p-6"
    >
      <h2 className="text-xl font-bold">Configuración general</h2>
      {state.saved && !error ? (
        <Notice tone="success" label="Configuración guardada">
          Los cambios del negocio se guardaron correctamente.
        </Notice>
      ) : null}
      {error ? (
        <Notice tone="error" label="No se guardó">
          {error}
        </Notice>
      ) : null}
      <label className="flex flex-col gap-2 text-base font-bold">
        Cómo se presenta
        <select
          name="catalogKind"
          defaultValue={values.catalogKind}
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
        defaultValue={values.whatsappPhone ?? ""}
        hint="10 dígitos. Se usa si la sucursal no tiene el suyo."
        labelClassName="font-bold"
      />
      <TextField
        label="Anticipo sugerido (%)"
        name="suggestedDepositPercent"
        inputMode="numeric"
        optional
        defaultValue={
          values.suggestedDepositPercent > 0
            ? String(values.suggestedDepositPercent)
            : ""
        }
        placeholder="0"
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
        optional
        defaultValue={
          values.deliveryFeeCents > 0
            ? (values.deliveryFeeCents / 100).toFixed(2)
            : ""
        }
        placeholder="0.00"
        hint="Se suma al elegir entrega a domicilio."
      />
      <Button
        type="submit"
        size="md"
        disabled={pending}
        className="w-full text-lg font-bold xl:w-auto xl:self-start xl:px-8"
      >
        {pending ? "Guardando…" : "Guardar negocio"}
      </Button>
    </form>
  );
}
