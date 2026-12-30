"use client";

import { useActionState, useId, useState } from "react";
import { ProductForm } from "./product-form";
import {
  branchPriceMessage,
  isValidBranchPrice,
} from "@/modules/catalog/branch-price";
import type { NewProductState } from "@/modules/catalog/new-product-state";

type Branch = { id: string; name: string };

/** Nombre del campo que marca «Usar el precio de venta» de una sucursal. */
export function basePriceToggleName(branchId: string): string {
  return `use-base-price-${branchId}`;
}

/** Nombre del campo de precio propio de una sucursal. */
export function branchPriceName(branchId: string): string {
  return `price-${branchId}`;
}

/**
 * Nombre del borrador del precio propio. Conserva lo escrito aunque la
 * sucursal herede o esté desmarcada; el servidor nunca lo usa como precio.
 */
export function branchDraftName(branchId: string): string {
  return `price-draft-${branchId}`;
}

/**
 * Sucursales seleccionadas cuyo precio propio restaurado no es válido.
 * El servidor solo guarda las casillas marcadas, así que la ausencia del
 * campo significa «precio propio activo».
 */
function invalidRestoredBranches(
  branches: Branch[],
  selected: string[],
  values: Record<string, string[]>,
): string[] {
  return branches
    .filter(
      (branch) =>
        selected.includes(branch.id) &&
        values[basePriceToggleName(branch.id)]?.[0] !== "on" &&
        !isValidBranchPrice(values[branchPriceName(branch.id)]?.[0] ?? ""),
    )
    .map((branch) => branch.id);
}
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
  // Un precio propio inválido bloquea el envío antes de tocar el servidor.
  // Se reinicia en cada revisión porque el formulario se vuelve a montar.
  const [invalidPrices, setInvalidPrices] = useState<string[]>(() =>
    state.revision
      ? invalidRestoredBranches(branches, selected, state.values)
      : [],
  );
  const [revision, setRevision] = useState(state.revision);
  if (revision !== state.revision) {
    setRevision(state.revision);
    setInvalidPrices(invalidRestoredBranches(branches, selected, state.values));
  }

  return (
    <ProductForm
      key={state.revision}
      action={submit}
      error={state.error}
      pending={pending}
      submitLabel={pending ? "Guardando…" : "Crear producto"}
      categories={categories}
      extraValid={invalidPrices.length === 0}
      aside={
        <fieldset className="flex min-w-0 flex-col gap-4">
          <legend className="text-lg font-bold">
            Sucursales y existencias
          </legend>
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
              priceDraft={value(
                branchDraftName(branch.id),
                value(branchPriceName(branch.id)),
              )}
              useBase={
                state.revision
                  ? value(basePriceToggleName(branch.id)) === "on"
                  : true
              }
              onPriceValidity={(invalid) =>
                setInvalidPrices((current) => {
                  const rest = current.filter((id) => id !== branch.id);
                  return invalid ? [...rest, branch.id] : rest;
                })
              }
            />
          ))}
          <p className="text-sm text-muted-foreground">
            La visibilidad de cada producto no publica la sucursal. Para
            aparecer en el menú público, la sucursal también debe estar
            publicada.
          </p>
        </fieldset>
      }
      defaults={{
        name: value("productName"),
        category: value("category"),
        description: value("description"),
        price: value("price"),
        cost: value("cost"),
        kind: value("kind") === "bundle" ? "bundle" : "item",
      }}
    >
      <input
        type="hidden"
        name="idempotencyKey"
        value={value("idempotencyKey", initialKey)}
      />
    </ProductForm>
  );
}

function BranchFields({
  branch,
  selected: initiallySelected,
  tracked: initiallyTracked,
  visible,
  quantity,
  priceDraft,
  useBase: initiallyUseBase,
  onPriceValidity,
}: {
  branch: Branch;
  selected: boolean;
  tracked: boolean;
  visible: boolean;
  quantity: string;
  priceDraft: string;
  useBase: boolean;
  onPriceValidity: (invalid: boolean) => void;
}) {
  const [selected, setSelected] = useState(initiallySelected);
  const [tracked, setTracked] = useState(initiallyTracked);
  const [useBase, setUseBase] = useState(initiallyUseBase);
  // Lo escrito se conserva al volver a «Usar el precio de venta» o al
  // deseleccionar la sucursal; solo se envía con modo propio y sucursal
  // marcada.
  const [draftPrice, setDraftPrice] = useState(priceDraft);
  const priceError =
    selected && !useBase ? branchPriceMessage(draftPrice, branch.name) : null;
  const priceId = useId();
  const errorId = `${priceId}-error`;
  const hintId = `${priceId}-hint`;

  function report(nextSelected: boolean, nextUseBase: boolean, next: string) {
    onPriceValidity(
      nextSelected &&
        !nextUseBase &&
        branchPriceMessage(next, branch.name) !== null,
    );
  }

  return (
    <div
      role="group"
      aria-label={`Configuración de ${branch.name}`}
      className="min-w-0 rounded-md border border-border p-3"
    >
      <label className="flex items-center gap-3">
        <input
          type="checkbox"
          className="size-5 accent-primary"
          name="branch"
          value={branch.id}
          checked={selected}
          onChange={(event) => {
            setSelected(event.target.checked);
            report(event.target.checked, useBase, draftPrice);
          }}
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
        <div className="flex flex-col gap-2 border-t border-border pt-3">
          <p className="text-sm text-muted-foreground">
            Si usas el precio de venta, los cambios de ese precio también
            aplican aquí. Un precio propio solo cambia {branch.name}.
          </p>
          <label className="flex min-h-11 items-center gap-3 text-base font-semibold">
            <input
              type="checkbox"
              name={basePriceToggleName(branch.id)}
              className="size-5 shrink-0 accent-primary"
              checked={useBase}
              onChange={(event) => {
                setUseBase(event.target.checked);
                report(selected, event.target.checked, draftPrice);
              }}
            />
            Usar el precio de venta
          </label>
          {/* Lo escrito se conserva en el estado para reelecciones y cambios
              de modo; mientras se hereda o la sucursal no está marcada, el
              campo no se monta y no viaja ningún precio propio al servidor.
              El borrador también viaja como campo oculto para que un error
              recuperable no borre lo escrito en modo herencia. */}
          <input
            type="hidden"
            name={branchDraftName(branch.id)}
            value={draftPrice}
          />
          {selected && !useBase ? (
            <div className="flex flex-col gap-2">
              <label
                htmlFor={priceId}
                className="text-base font-semibold text-foreground"
              >
                Precio de esta sucursal
              </label>
              <div className="relative">
                <input
                  id={priceId}
                  name={branchPriceName(branch.id)}
                  type="text"
                  inputMode="decimal"
                  value={draftPrice}
                  onChange={(event) => {
                    setDraftPrice(event.target.value);
                    report(selected, useBase, event.target.value);
                  }}
                  aria-invalid={priceError ? true : undefined}
                  aria-describedby={
                    priceError ? `${hintId} ${errorId}` : hintId
                  }
                  className={`h-12 w-full rounded-md border bg-surface px-4 pr-16 text-base text-foreground placeholder:text-ink-400 ${
                    priceError ? "border-status-error" : "border-border"
                  }`}
                  placeholder="0.00"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-base text-ink-500"
                >
                  MXN
                </span>
              </div>
              <p id={hintId} className="text-sm text-muted-foreground">
                Mayor que $0.00, máximo $999,999.99 y hasta dos decimales.
              </p>
              {priceError ? (
                <p
                  id={errorId}
                  className="text-sm font-semibold text-status-error"
                >
                  {priceError}
                </p>
              ) : null}
            </div>
          ) : null}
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
