"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { SearchX } from "lucide-react";
import {
  CatalogSearch,
  ProductThumb,
} from "@/components/catalog/catalog-parts";
import {
  CategoryChips,
  categoriesOf,
} from "@/components/catalog/category-chips";
import { ShowMoreFooter, useShowMore } from "@/components/catalog/show-more";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge } from "@/components/ui/status-badge";
import { productPath } from "@/lib/routes";
import { cn } from "@/lib/utils";

export type InventoryRow = {
  productId: string;
  name: string;
  category: string;
  photoObjectKey: string | null;
  trackStock: boolean;
  quantityOnHand: number | null;
  soldOut: boolean;
};

/**
 * Existencias de las ofertas de una sucursal. Solo lectura: Ajustar y
 * Configurar llevan a la sección de la ficha, sin mutar aquí.
 */
export function InventoryList({
  rows,
  branchId,
  shortcuts,
}: {
  rows: InventoryRow[];
  branchId: string;
  /** Accesos de gestión en mobile, entre los filtros y la lista. */
  shortcuts?: ReactNode;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const categories = useMemo(() => categoriesOf(rows), [rows]);
  const visible = useMemo(() => {
    const text = query.trim().toLocaleLowerCase("es-MX");
    return rows.filter((row) => {
      if (category && row.category !== category) return false;
      if (!text) return true;
      return `${row.name} ${row.category}`
        .toLocaleLowerCase("es-MX")
        .includes(text);
    });
  }, [rows, query, category]);
  const filtered = query.trim() !== "" || category != null;
  const { shown, containerRef, reset, showMore } = useShowMore(visible);

  function search(text: string) {
    setQuery(text);
    reset();
  }

  function filterBy(name: string | null) {
    setCategory(name);
    reset();
  }

  function clearFilters() {
    search("");
    filterBy(null);
    searchRef.current?.focus();
  }

  return (
    <div className="flex flex-col gap-4 md:rounded-lg md:border md:border-border md:bg-surface md:p-4 lg:p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
        <CatalogSearch
          id="buscar-existencias"
          label="Buscar en el inventario"
          value={query}
          onChange={search}
          inputRef={searchRef}
          className="lg:w-80 lg:shrink-0"
        />
        <CategoryChips
          categories={categories}
          selected={category}
          onSelect={filterBy}
          className="lg:min-w-0 lg:flex-1"
        />
      </div>
      {shortcuts ? <div className="md:hidden">{shortcuts}</div> : null}
      <p className="sr-only" aria-live="polite">
        {filtered ? productCount(visible.length) : ""}
      </p>
      {visible.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="Ningún producto coincide"
          description="Prueba con otro nombre o categoría. El inventario no cambió."
          className="rounded-lg border border-border bg-surface md:border-0 md:py-8"
          action={
            <button
              type="button"
              onClick={clearFilters}
              className={buttonVariants({ variant: "outline", size: "md" })}
            >
              Limpiar filtros
            </button>
          }
        />
      ) : (
        <div ref={containerRef} className="flex flex-col gap-4">
          <ul
            aria-label="Existencias"
            className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface lg:hidden"
          >
            {shown.map((row, index) => (
              <li key={row.productId}>
                <InventoryCard row={row} branchId={branchId} index={index} />
              </li>
            ))}
          </ul>
          <div className="hidden overflow-hidden rounded-lg border border-border lg:block">
            <table className="w-full text-left">
              <thead className="bg-surface-subtle">
                <tr className="text-sm font-semibold whitespace-nowrap text-foreground">
                  <th scope="col" className="px-4 py-3">
                    Producto
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Existencias
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Acción
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {shown.map((row, index) => (
                  <tr key={row.productId} className="bg-surface">
                    <td className="px-4 py-2">
                      <span className="flex items-center gap-3 text-base font-bold text-foreground">
                        <ProductThumb
                          productId={row.productId}
                          hasPhoto={row.photoObjectKey != null}
                          compact
                        />
                        <span className="min-w-0 break-words">{row.name}</span>
                      </span>
                    </td>
                    <td className="px-4 py-2">
                      <Stock row={row} />
                    </td>
                    <td className="px-4 py-2">
                      <StockLink row={row} branchId={branchId} index={index} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ShowMoreFooter
            shown={shown.length}
            total={visible.length}
            noun={productCount}
            onShowMore={showMore}
          />
        </div>
      )}
    </div>
  );
}

function InventoryCard({
  row,
  branchId,
  index,
}: {
  row: InventoryRow;
  branchId: string;
  index: number;
}) {
  return (
    <article className="flex items-center gap-3 px-3 py-3">
      <ProductThumb
        productId={row.productId}
        hasPhoto={row.photoObjectKey != null}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-2 min-[360px]:flex-row min-[360px]:items-center min-[360px]:gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h3 className="text-base font-bold break-words text-foreground">
            {row.name}
          </h3>
          <Stock row={row} />
        </div>
        <StockLink
          row={row}
          branchId={branchId}
          index={index}
          className="self-start min-[360px]:self-center"
        />
      </div>
    </article>
  );
}

function tracked(row: InventoryRow): boolean {
  return row.trackStock && row.quantityOnHand != null;
}

function Stock({ row }: { row: InventoryRow }) {
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
      {tracked(row) ? (
        <span className="text-base font-semibold text-foreground tabular-nums">
          {unitCount(row.quantityOnHand ?? 0)}
        </span>
      ) : (
        <span className="text-sm text-ink-500">Sin control de unidades</span>
      )}
      {row.soldOut ? <StatusBadge tone="error" label="Agotado" /> : null}
    </span>
  );
}

function StockLink({
  row,
  branchId,
  index,
  className,
}: {
  row: InventoryRow;
  branchId: string;
  index: number;
  className?: string;
}) {
  const counted = tracked(row);
  const href = `${productPath(row.productId)}#${counted ? "existencias" : "oferta"}-${branchId}`;
  return (
    <Link
      href={href}
      data-row={index}
      aria-label={`${counted ? "Ajustar" : "Configurar"} ${row.name}`}
      className={cn(
        buttonVariants({
          variant: counted ? "primary" : "outline",
          size: "md",
        }),
        "h-11 shrink-0 px-4",
        className,
      )}
    >
      {counted ? "Ajustar" : "Configurar"}
    </Link>
  );
}

function unitCount(count: number): string {
  return count === 1 ? "1 unidad" : `${count} unidades`;
}

function productCount(count: number): string {
  return count === 1 ? "1 producto" : `${count} productos`;
}
