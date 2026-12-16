"use client";

import { useEffect, useId, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { TextField } from "@/components/ui/text-field";
import type { ProductKind } from "@/modules/catalog/service";

export function ProductForm({
  action,
  error,
  defaults,
  submitLabel,
  productId,
  categories,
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
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const categoryListId = useId();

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
      action={action}
      className="flex flex-col gap-5"
      autoComplete="off"
      noValidate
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
      <TextField
        label="Descripción"
        name="description"
        defaultValue={defaults.description}
        hint="Opcional."
      />
      <TextField
        label="Precio base (MXN)"
        name="price"
        inputMode="decimal"
        required
        defaultValue={defaults.price}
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
      <Button type="submit">{submitLabel}</Button>
    </form>
  );
}
