"use client";

import { useActionState, useState } from "react";
import { ProductForm } from "./product-form";
import type { NewProductState } from "@/modules/catalog/new-product-state";

type Branch = { id: string; name: string };

export function NewProductForm({
  action,
  branches,
  activeBranchId,
  initialKey,
  categories,
}: {
  action: (state: NewProductState, data: FormData) => Promise<NewProductState>;
  branches: Branch[];
  activeBranchId: string;
  initialKey: string;
  categories: string[];
}) {
  const [state, submit, pending] = useActionState(action, {
    error: null,
    values: {},
    revision: 0,
  });
  const value = (name: string, fallback = "") =>
    state.values[name]?.[0] ?? fallback;
  const selected = state.revision
    ? (state.values.branch ?? [])
    : [activeBranchId];
  return (
    <ProductForm
      key={state.revision}
      action={submit}
      error={state.error}
      pending={pending}
      submitLabel={pending ? "Guardando…" : "Crear producto"}
      categories={categories}
      defaults={{
        name: value("productName"),
        category: value("category"),
        description: value("description"),
        price: value("price"),
        kind: value("kind") === "bundle" ? "bundle" : "item",
      }}
    >
      <input
        type="hidden"
        name="idempotencyKey"
        value={value("idempotencyKey", initialKey)}
      />
      <fieldset className="flex flex-col gap-4">
        <legend className="text-lg font-bold">Sucursales y existencias</legend>
        <p className="text-sm text-muted-foreground">
          Selecciona al menos una sucursal. La sucursal activa está
          preseleccionada. Contar unidades es independiente del tipo de
          producto.
        </p>
        {branches.map((branch) => (
          <BranchFields
            key={branch.id}
            branch={branch}
            selected={selected.includes(branch.id)}
            tracked={value(`track-${branch.id}`) === "on"}
            visible={value(`visible-${branch.id}`) === "on"}
            quantity={value(`quantity-${branch.id}`)}
          />
        ))}
        <p className="text-sm text-muted-foreground">
          La visibilidad de cada producto no publica la sucursal. Para aparecer
          en el menú público, la sucursal también debe estar publicada.
        </p>
      </fieldset>
    </ProductForm>
  );
}

function BranchFields({
  branch,
  selected: initiallySelected,
  tracked: initiallyTracked,
  visible,
  quantity,
}: {
  branch: Branch;
  selected: boolean;
  tracked: boolean;
  visible: boolean;
  quantity: string;
}) {
  const [selected, setSelected] = useState(initiallySelected);
  const [tracked, setTracked] = useState(initiallyTracked);
  return (
    <div
      role="group"
      aria-label={`Configuración de ${branch.name}`}
      className="rounded-md border border-border p-3"
    >
      <label className="flex items-center gap-3">
        <input
          type="checkbox"
          className="size-5 accent-primary"
          name="branch"
          value={branch.id}
          checked={selected}
          onChange={(event) => setSelected(event.target.checked)}
        />
        {branch.name}
      </label>
      <div hidden={!selected} className="mt-3 flex flex-col gap-3 pl-2">
        <label className="flex items-center gap-3">
          <input
            type="checkbox"
            className="size-5 accent-primary"
            name={`track-${branch.id}`}
            checked={tracked}
            onChange={(event) => setTracked(event.target.checked)}
          />
          Contar unidades
        </label>
        <div hidden={!tracked} className="flex flex-col gap-2">
          <label className="flex flex-col gap-2">
            Existencia inicial de {branch.name}
            <input
              name={`quantity-${branch.id}`}
              type="number"
              inputMode="numeric"
              min="0"
              max="2147483647"
              step="1"
              required={selected && tracked}
              aria-describedby={`quantity-hint-${branch.id}`}
              defaultValue={quantity}
              className="h-12 rounded-md border border-border bg-surface px-3 font-normal"
            />
          </label>
          <p
            id={`quantity-hint-${branch.id}`}
            className="text-sm text-muted-foreground"
          >
            Obligatoria. Escribe un número entero desde 0.
          </p>
        </div>
        <label className="flex items-center gap-3">
          <input
            type="checkbox"
            className="size-5 accent-primary"
            name={`visible-${branch.id}`}
            defaultChecked={visible}
          />
          Visible en el menú público
        </label>
      </div>
    </div>
  );
}
