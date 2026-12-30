"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { TextField } from "@/components/ui/text-field";
import { cn } from "@/lib/utils";
import { isValidCostInput, parseAmountToCents } from "@/modules/charges/amount";
import type { ProductKind } from "@/modules/catalog/service";

export function ProductForm({
  action,
  error,
  defaults,
  submitLabel,
  productId,
  categories,
  children,
  aside,
  extraValid = true,
  pending = false,
}: {
  action: (formData: FormData) => void | Promise<void>;
  error: string | null;
  defaults: {
    name: string;
    category: string;
    description: string;
    price: string;
    /** Costo de adquisición; vacío = no capturado (margen desconocido). */
    cost: string;
    kind: ProductKind;
  };
  submitLabel: string;
  productId?: string;
  categories: string[];
  children?: ReactNode;
  /**
   * Contenido secundario (sucursales del alta). Cuando llega, el formulario
   * usa dos columnas desde 1024 px y ocupa el ancho disponible. La edición no
   * lo pasa y conserva la columna única de siempre.
   */
  aside?: ReactNode;
  /** Validez de campos que viven fuera de este formulario (p. ej. precios). */
  extraValid?: boolean;
  pending?: boolean;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const categoryListId = useId();
  const [canCreate, setCanCreate] = useState(
    () =>
      defaults.name.trim().length >= 2 &&
      defaults.category.trim().length > 0 &&
      parseAmountToCents(defaults.price).ok &&
      costIsAcceptable(defaults.cost),
  );
  const canSubmit = canCreate && extraValid;

  useEffect(() => {
    // Alta nueva: Next deja la pantalla montada al salir (cacheComponents).
    // Al volver, el nombre del producto anterior seguía en el campo.
    if (productId) return;
    const form = formRef.current;
    form?.reset();
    function onPageShow(event: PageTransitionEvent) {
      if (event.persisted) formRef.current?.reset();
    }
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, [productId]);

  const twoColumns = aside != null;
  const fields = (
    <>
      <TextField
        label="Nombre"
        name="productName"
        required
        defaultValue={defaults.name}
        autoComplete="off"
      />
      <TextField
        label="Categoría"
        name="category"
        required
        defaultValue={defaults.category}
        autoComplete="off"
        list={categoryListId}
        hint="Si no existe, se agrega al guardar."
      />
      <datalist id={categoryListId}>
        {categories.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
      <DescriptionField
        name="description"
        defaultValue={defaults.description}
      />
      {/* Compra antes que venta: es el orden en que el comerciante razona el
          margen, y deja el precio de venta junto a las sucursales. */}
      <CostField defaultValue={defaults.cost} />
      <TextField
        label="Precio de venta"
        name="price"
        inputMode="decimal"
        required
        defaultValue={defaults.price}
        suffix="MXN"
        hint="Pesos mexicanos. Cada sucursal puede usar otro precio."
      />
      <label className="flex flex-col gap-2 text-base font-semibold text-foreground">
        Tipo
        <select
          name="kind"
          defaultValue={defaults.kind}
          className="h-12 rounded-md border border-border bg-surface px-4 font-normal"
        >
          <option value="item">Artículo</option>
          <option value="bundle">Paquete</option>
        </select>
      </label>
    </>
  );
  const submit = (
    <Button
      type="submit"
      size="lg"
      disabled={pending || (!productId && !canSubmit)}
    >
      {submitLabel}
    </Button>
  );
  return (
    <form
      ref={formRef}
      data-unsaved-product={productId ? "" : undefined}
      action={action}
      className={cn(
        "flex flex-col gap-5",
        // Desde 1024 px el alta aprovecha el ancho del shell: datos generales
        // a la izquierda y sucursales a la derecha. La edición no pasa `aside`
        // y conserva su columna única.
        twoColumns &&
          "lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-start lg:gap-6",
      )}
      autoComplete="off"
      noValidate
      onInput={(event) => {
        if (productId) return;
        const fields = new FormData(event.currentTarget);
        const name = String(fields.get("productName") ?? "").trim();
        const category = String(fields.get("category") ?? "").trim();
        const description = String(fields.get("description") ?? "").trim();
        const price = parseAmountToCents(String(fields.get("price") ?? ""));
        const cost = String(fields.get("cost") ?? "");
        const valid =
          name.length >= 2 &&
          name.length <= 80 &&
          category.length >= 1 &&
          category.length <= 40 &&
          description.length <= 280 &&
          price.ok &&
          costIsAcceptable(cost);
        setCanCreate(valid);
      }}
      onReset={() => {
        setCanCreate(
          defaults.name.trim().length >= 2 &&
            defaults.category.trim().length > 0 &&
            parseAmountToCents(defaults.price).ok &&
            costIsAcceptable(defaults.cost),
        );
      }}
    >
      {productId ? (
        <input type="hidden" name="productId" value={productId} />
      ) : null}
      {error ? (
        <Notice
          tone="error"
          label="Revisa el producto"
          className={twoColumns ? "lg:col-span-2" : undefined}
        >
          {error}
        </Notice>
      ) : null}
      {twoColumns ? (
        <>
          <div className="flex min-w-0 flex-col gap-5">{fields}</div>
          <div className="flex min-w-0 flex-col gap-5">
            {aside}
            {children}
            {submit}
          </div>
        </>
      ) : (
        <>
          {fields}
          {children}
          {submit}
        </>
      )}
    </form>
  );
}

/** `true` si el costo está vacío (opcional) o es un importe válido, con `0`. */
function costIsAcceptable(raw: string): boolean {
  return raw.trim() === "" || isValidCostInput(raw);
}

/**
 * Precio de compra. Opcional: sin él no se muestra margen, en lugar de un
 * cero falso. Solo lo ve el comercio; nunca viaja al menú público ni a la caja.
 */
function CostField({ defaultValue }: { defaultValue: string }) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const [error, setError] = useState<string | null>(null);
  const message = error
    ? "Escribe el precio de compra solo con números, por ejemplo 30 o 30.50."
    : null;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-baseline gap-x-1.5">
        <label htmlFor={id} className="text-base font-semibold text-foreground">
          Precio de compra
        </label>
        <span id={`${id}-optional`} className="text-base text-muted-foreground">
          (opcional)
        </span>
      </div>
      <div className="relative">
        <input
          id={id}
          name="cost"
          inputMode="decimal"
          defaultValue={defaultValue}
          autoComplete="off"
          aria-invalid={message ? true : undefined}
          aria-describedby={
            message ? `${hintId} ${errorId}` : `${hintId} ${id}-optional`
          }
          className={cn(
            "h-12 w-full rounded-md border bg-surface px-4 pr-16 text-base text-foreground placeholder:text-ink-400",
            message ? "border-status-error" : "border-border",
          )}
          placeholder="0.00"
          onInput={(event) => {
            const value = event.currentTarget.value;
            setError(
              value.trim() !== "" && !isValidCostInput(value) ? "x" : null,
            );
          }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-base text-ink-500"
        >
          MXN
        </span>
      </div>
      <p id={hintId} className="text-sm text-muted-foreground">
        Lo que te cuesta comprarlo. Solo lo ves tú; con esto calculamos tu
        margen.
      </p>
      {message ? (
        <p id={errorId} className="text-sm font-semibold text-status-error">
          {message}
        </p>
      ) : null}
    </div>
  );
}

/** Descripción multilínea opcional (máx. 280 según el servicio). */
function DescriptionField({
  name,
  defaultValue,
}: {
  name: string;
  defaultValue: string;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-baseline gap-x-1.5">
        <label htmlFor={id} className="text-base font-semibold text-foreground">
          Descripción
        </label>
        <span className="text-base text-muted-foreground">(opcional)</span>
      </div>
      <textarea
        id={id}
        name={name}
        rows={3}
        maxLength={280}
        defaultValue={defaultValue}
        className="w-full rounded-md border border-border bg-surface px-4 py-3 text-base text-foreground placeholder:text-ink-400"
      />
      <p className="text-sm text-muted-foreground">
        Opcional. Hasta 280 caracteres.
      </p>
    </div>
  );
}
