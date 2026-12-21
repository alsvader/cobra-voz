"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, ChevronRight, SearchX } from "lucide-react";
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
import { formatMxn } from "@/modules/charges/amount";
import type { ProductSummary } from "@/modules/catalog/service";
import { productPath } from "@/lib/routes";

export { PAGE_SIZE as PRODUCT_PAGE_SIZE } from "@/components/catalog/show-more";

/**
 * Catálogo global del negocio. La búsqueda y las categorías filtran en el
 * cliente; la sucursal activa no cambia la lista ni el precio base.
 */
export function ProductCatalog({
  products,
  shortcuts,
  action,
}: {
  products: ProductSummary[];
  /** Alta en la franja de herramientas desde desktop (G05-024). */
  action?: ReactNode;
  /** Accesos de gestión en mobile, entre los filtros y la lista; desde tablet los reemplaza CatalogTabs. */
  shortcuts?: ReactNode;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const categories = useMemo(() => categoriesOf(products), [products]);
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
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-4 md:rounded-lg md:border md:border-border md:bg-surface md:p-4 lg:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
          <CatalogSearch
            id="buscar-productos"
            label="Buscar productos"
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
          {action ? (
            <div className="hidden shrink-0 xl:ml-auto xl:flex">{action}</div>
          ) : null}
        </div>
        {shortcuts ? <div className="md:hidden">{shortcuts}</div> : null}
        <p className="sr-only" aria-live="polite">
          {filtered ? productCount(visible.length) : ""}
        </p>
        {visible.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title="Ningún producto coincide"
            description="Prueba con otro nombre o categoría. El catálogo no cambió."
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
              aria-label="Productos"
              className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface lg:hidden"
            >
              {shown.map((product, index) => (
                <li key={product.id}>
                  <ProductRow product={product} row={index} />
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
                      Categoría
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Precio base
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Sucursales
                    </th>
                    <th scope="col" className="w-16 px-4 py-3">
                      <span className="sr-only">Editar</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {shown.map((product, index) => (
                    <tr key={product.id} className="bg-surface">
                      <td className="px-4 py-2">
                        <Link
                          href={productPath(product.id)}
                          data-row={index}
                          className="flex items-center gap-3 rounded-md text-base font-bold text-foreground hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                        >
                          <ProductThumb
                            productId={product.id}
                            hasPhoto={product.photoObjectKey != null}
                            compact
                          />
                          <span className="min-w-0 break-words">
                            {product.name}
                            {product.kind === "bundle" ? (
                              <span className="ml-2 text-sm font-normal text-ink-500">
                                Paquete
                              </span>
                            ) : null}
                          </span>
                        </Link>
                      </td>
                      <td className="px-4 py-2 text-base whitespace-nowrap text-foreground">
                        {product.category}
                      </td>
                      <td className="px-4 py-2 text-base whitespace-nowrap text-foreground tabular-nums">
                        {formatMxn(product.basePriceCents)}
                      </td>
                      <td className="px-4 py-2 text-base whitespace-nowrap text-foreground tabular-nums">
                        {product.offerCount}
                      </td>
                      <td className="px-4 py-2 text-right">
                        <Link
                          href={productPath(product.id)}
                          tabIndex={-1}
                          aria-hidden="true"
                          className="inline-flex size-10 items-center justify-center rounded-md border border-border-interactive text-primary transition-colors duration-150 hover:bg-muted"
                        >
                          <ArrowRight className="size-5" />
                        </Link>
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
    </div>
  );
}

function ProductRow({
  product,
  row,
}: {
  product: ProductSummary;
  row: number;
}) {
  return (
    <Link
      href={productPath(product.id)}
      data-row={row}
      className="flex min-h-20 items-center gap-3 px-3 py-3 transition-colors duration-150 hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus"
    >
      <ProductThumb
        productId={product.id}
        hasPhoto={product.photoObjectKey != null}
      />
      <span className="flex min-w-0 flex-1 flex-col gap-1 min-[360px]:flex-row min-[360px]:items-center min-[360px]:gap-3">
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-base font-bold break-words text-foreground">
            {product.name}
          </span>
          <span className="text-sm text-ink-500">
            {product.category}
            {product.kind === "bundle" ? " · Paquete" : ""}
          </span>
        </span>
        <span className="flex flex-col min-[360px]:shrink-0 min-[360px]:items-end min-[360px]:text-right">
          <span className="text-xs text-ink-500">Precio base</span>
          <span className="text-base font-bold text-foreground tabular-nums">
            {formatMxn(product.basePriceCents)}
          </span>
          <span className="text-sm text-ink-500">
            {branchCount(product.offerCount)}
          </span>
        </span>
      </span>
      <ChevronRight
        aria-hidden="true"
        className="size-5 shrink-0 text-foreground"
      />
    </Link>
  );
}

function branchCount(count: number): string {
  return count === 1 ? "1 sucursal" : `${count} sucursales`;
}

function productCount(count: number): string {
  return count === 1 ? "1 producto" : `${count} productos`;
}
