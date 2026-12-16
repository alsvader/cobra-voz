"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { formatMxn } from "@/modules/charges/amount";
import type { ProductSummary } from "@/modules/catalog/service";
import { productPath } from "@/lib/routes";

export function ProductCatalog({ products }: { products: ProductSummary[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const categories = useMemo(
    () => [...new Set(products.map((product) => product.category))].sort(),
    [products],
  );
  const visible = useMemo(() => {
    const text = query.trim().toLocaleLowerCase("es-MX");
    return products.filter((product) => {
      if (category && product.category !== category) return false;
      if (!text) return true;
      return `${product.name} ${product.category}`
        .toLocaleLowerCase("es-MX")
        .includes(text);
    });
  }, [products, query, category]);

  return (
    <div className="flex flex-col gap-4">
      <label className="flex flex-col gap-2 text-sm font-semibold">
        Buscar productos
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="h-12 rounded-md border border-border bg-surface px-4 text-base font-normal"
        />
      </label>
      {categories.length > 1 ? (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Categoría">
          <Chip
            label="Todos"
            selected={category == null}
            onClick={() => setCategory(null)}
          />
          {categories.map((name) => (
            <Chip
              key={name}
              label={name}
              selected={category === name}
              onClick={() => setCategory(name)}
            />
          ))}
        </div>
      ) : null}
      {visible.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Ningún producto coincide. El catálogo no cambió.
        </p>
      ) : (
        <>
          <ul className="flex flex-col gap-3 lg:hidden">
            {visible.map((product) => (
              <li key={product.id}>
                <ProductRow product={product} />
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto lg:block">
            <table className="w-full min-w-[40rem] border-separate border-spacing-y-2 text-left">
              <thead>
                <tr className="text-sm text-ink-500">
                  <th className="px-3 font-semibold">Producto</th>
                  <th className="px-3 font-semibold">Categoría</th>
                  <th className="px-3 font-semibold">Precio base</th>
                  <th className="px-3 font-semibold">Sucursales</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((product) => (
                  <tr key={product.id} className="bg-surface">
                    <td className="rounded-l-lg border border-r-0 border-border px-3 py-3">
                      <Link
                        href={productPath(product.id)}
                        className="flex items-center gap-3 font-semibold"
                      >
                        <Thumb product={product} />
                        {product.name}
                        {product.kind === "bundle" ? (
                          <span className="text-sm font-normal text-ink-500">
                            Paquete
                          </span>
                        ) : null}
                      </Link>
                    </td>
                    <td className="border-y border-border px-3">{product.category}</td>
                    <td className="border-y border-border px-3 tabular-nums">
                      {formatMxn(product.basePriceCents)}
                    </td>
                    <td className="rounded-r-lg border border-l-0 border-border px-3">
                      {branchCount(product.offerCount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

function ProductRow({ product }: { product: ProductSummary }) {
  return (
    <Link
      href={productPath(product.id)}
      className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface px-4 py-3"
    >
      <span className="flex min-w-0 items-center gap-3">
        <Thumb product={product} />
        <span className="min-w-0">
          <span className="block truncate text-base font-semibold text-foreground">
            {product.name}
          </span>
          <span className="block text-sm text-muted-foreground">
            {product.category}
            {product.kind === "bundle" ? " · Paquete" : ""}
            {" · "}
            {branchCount(product.offerCount)}
          </span>
        </span>
      </span>
      <span className="shrink-0 text-right">
        <span className="block text-xs font-medium text-ink-500">Precio base</span>
        <span className="font-semibold tabular-nums">
          {formatMxn(product.basePriceCents)}
        </span>
      </span>
    </Link>
  );
}

function Thumb({ product }: { product: ProductSummary }) {
  if (!product.photoObjectKey) {
    return (
      <span
        aria-hidden="true"
        className="size-12 shrink-0 rounded-md bg-surface-subtle"
      />
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      alt=""
      src={`/api/productos/${product.id}/foto`}
      className="size-12 shrink-0 rounded-md object-cover"
    />
  );
}

function Chip({
  label,
  selected,
  onClick,
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={
        selected
          ? "min-h-11 rounded-full bg-primary-soft px-4 text-sm font-semibold text-primary"
          : "min-h-11 rounded-full border border-border bg-surface px-4 text-sm font-semibold"
      }
    >
      {label}
    </button>
  );
}

function branchCount(count: number): string {
  return count === 1 ? "1 sucursal" : `${count} sucursales`;
}
