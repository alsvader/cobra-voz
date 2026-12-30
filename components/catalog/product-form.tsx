"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { TextField } from "@/components/ui/text-field";
import { parseAmountToCents } from "@/modules/charges/amount";
import type { ProductKind } from "@/modules/catalog/service";

export function ProductForm({
  action,
  error,
  defaults,
  submitLabel,
  productId,
  categories,
  children,
  pending = false,
}: {
  action: (formData: FormData) => void | Promise<void>;
  error: string | null;
  defaults: {
    name: string;
    category: string;
    description: string;
    price: string;
    kind: ProductKind;
  };
  submitLabel: string;
  productId?: string;
  categories: string[];
  children?: ReactNode;
  pending?: boolean;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const categoryListId = useId();
  const [canCreate, setCanCreate] = useState(
    () =>
      defaults.name.trim().length >= 2 &&
      defaults.category.trim().length > 0 &&
      parseAmountToCents(defaults.price).ok,
  );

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

  return (
    <form
      ref={formRef}
      data-unsaved-product={productId ? "" : undefined}
      action={action}
      className="flex flex-col gap-5"
      autoComplete="off"
      noValidate
      onInput={(event) => {
        if (productId) return;
        const fields = new FormData(event.currentTarget);
        const name = String(fields.get("productName") ?? "").trim();
        const category = String(fields.get("category") ?? "").trim();
        const description = String(fields.get("description") ?? "").trim();
        const price = parseAmountToCents(String(fields.get("price") ?? ""));
        setCanCreate(
          name.length >= 2 &&
            name.length <= 80 &&
            category.length >= 1 &&
            category.length <= 40 &&
            description.length <= 280 &&
            price.ok,
        );
      }}
      onReset={() =>
        setCanCreate(
          defaults.name.trim().length >= 2 &&
            defaults.category.trim().length > 0 &&
            parseAmountToCents(defaults.price).ok,
        )
      }
    >
      {productId ? (
        <input type="hidden" name="productId" value={productId} />
      ) : null}
      {error ? (
        <Notice tone="error" label="Revisa el producto">
          {error}
        </Notice>
      ) : null}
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
      <TextField
        label="Precio base"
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
      {children}
      <Button
        type="submit"
        size="lg"
        disabled={pending || (!productId && !canCreate)}
      >
        {submitLabel}
      </Button>
    </form>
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
