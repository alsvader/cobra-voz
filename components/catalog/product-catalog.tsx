"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronRight,
  ImageOff,
  Search,
  SearchX,
  type LucideIcon,
} from "lucide-react";
import { categoryIcon } from "@/components/catalog/category-icon";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { formatMxn } from "@/modules/charges/amount";
import type { ProductSummary } from "@/modules/catalog/service";
import { productPath } from "@/lib/routes";
import { cn } from "@/lib/utils";

/** Filas por tanda: «Mostrar más» agrega otra igual. */
export const PRODUCT_PAGE_SIZE = 30;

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
  const [limit, setLimit] = useState(PRODUCT_PAGE_SIZE);
  const searchRef = useRef<HTMLInputElement>(null);
  const listsRef = useRef<HTMLDivElement>(null);
  const chipsRef = useRef<HTMLDivElement>(null);
  const [chipFade, setChipFade] = useState({ start: false, end: false });
  const focusRow = useRef<number | null>(null);
  const categories = useMemo(
    () =>
      [...new Set(products.map((product) => product.category))].sort((a, b) =>
        a.localeCompare(b, "es-MX"),
      ),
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
  const filtered = query.trim() !== "" || category != null;
  const shown = visible.slice(0, limit);

  useEffect(() => {
    if (focusRow.current == null) return;
    const rows = [
      ...(listsRef.current?.querySelectorAll<HTMLElement>(
        `[data-row="${focusRow.current}"]`,
      ) ?? []),
    ];
    focusRow.current = null;
    (rows.find((row) => row.offsetParent !== null) ?? rows[0])?.focus();
  }, [limit]);

  useEffect(() => {
    const row = chipsRef.current;
    if (!row) return;
    const update = () =>
      setChipFade({
        start: row.scrollLeft > 1,
        end: row.scrollLeft + row.clientWidth < row.scrollWidth - 1,
      });
    update();
    row.addEventListener("scroll", update, { passive: true });
    const observer =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    observer?.observe(row);
    return () => {
      row.removeEventListener("scroll", update);
      observer?.disconnect();
    };
  }, [categories.length]);

  function search(text: string) {
    setQuery(text);
    setLimit(PRODUCT_PAGE_SIZE);
  }

  function filterBy(name: string | null) {
    setCategory(name);
    setLimit(PRODUCT_PAGE_SIZE);
  }

  function clearFilters() {
    search("");
    filterBy(null);
    searchRef.current?.focus();
  }

  function showMore() {
    focusRow.current = limit;
    setLimit(limit + PRODUCT_PAGE_SIZE);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-4 md:rounded-lg md:border md:border-border md:bg-surface md:p-4 lg:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
          <div className="relative lg:w-80 lg:shrink-0">
            <label htmlFor="buscar-productos" className="sr-only">
              Buscar productos
            </label>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-500"
            />
            <input
              ref={searchRef}
              id="buscar-productos"
              type="search"
              value={query}
              placeholder="Buscar producto"
              autoComplete="off"
              onChange={(event) => search(event.target.value)}
              className="h-12 w-full rounded-md border border-border-interactive bg-surface pr-4 pl-12 text-base text-foreground placeholder:text-ink-500"
            />
          </div>
          {categories.length > 0 ? (
            <div
              ref={chipsRef}
              style={chipMask(chipFade)}
              className="-mx-4 -my-1 flex scroll-px-4 gap-2 overflow-x-auto overscroll-x-contain px-4 py-1 [scrollbar-width:none] min-[360px]:-mx-5 min-[360px]:scroll-px-5 min-[360px]:px-5 md:-mx-1 md:scroll-px-1 md:px-1 lg:min-w-0 lg:flex-1 [&::-webkit-scrollbar]:hidden"
              role="group"
              aria-label="Categoría"
            >
              <Chip
                label="Todos"
                selected={category == null}
                onClick={() => filterBy(null)}
              />
              {categories.map((name) => (
                <Chip
                  key={name}
                  label={name}
                  icon={categoryIcon(name)}
                  selected={category === name}
                  onClick={() => filterBy(name)}
                />
              ))}
            </div>
          ) : null}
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
          <div ref={listsRef} className="flex flex-col gap-4">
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
                          <Thumb product={product} compact />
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
            {visible.length > PRODUCT_PAGE_SIZE ? (
              <div className="flex flex-col items-center gap-3 text-center">
                <p className="text-sm text-ink-500">
                  Mostrando {shown.length} de {productCount(visible.length)}
                </p>
                {shown.length < visible.length ? (
                  <button
                    type="button"
                    onClick={showMore}
                    className={cn(
                      buttonVariants({ variant: "outline", size: "md" }),
                      "w-full min-[390px]:w-auto",
                    )}
                  >
                    Mostrar más
                  </button>
                ) : null}
              </div>
            ) : null}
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
      <Thumb product={product} />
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

function Thumb({
  product,
  compact = false,
}: {
  product: ProductSummary;
  compact?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const size = cn(
    "size-12 shrink-0 rounded-md",
    !compact && "min-[360px]:size-14",
  );
  if (!product.photoObjectKey || failed) {
    return (
      <span
        aria-hidden="true"
        className={cn(
          size,
          "flex items-center justify-center bg-surface-subtle text-ink-500",
        )}
      >
        <ImageOff className="size-5" />
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      alt=""
      src={`/api/productos/${product.id}/foto`}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={cn(size, "bg-surface-subtle object-cover")}
    />
  );
}

function Chip({
  label,
  icon: Icon,
  selected,
  onClick,
}: {
  label: string;
  icon?: LucideIcon;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      onFocus={(event) =>
        event.currentTarget.scrollIntoView({
          block: "nearest",
          inline: "nearest",
        })
      }
      className={cn(
        "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-colors duration-150",
        selected
          ? "bg-primary text-primary-foreground hover:bg-teal-700"
          : "border border-border bg-surface text-foreground hover:bg-muted",
      )}
    >
      {Icon ? (
        <Icon
          aria-hidden="true"
          className={cn("size-4 shrink-0", !selected && "text-primary")}
        />
      ) : null}
      {label}
    </button>
  );
}

function branchCount(count: number): string {
  return count === 1 ? "1 sucursal" : `${count} sucursales`;
}

function productCount(count: number): string {
  return count === 1 ? "1 producto" : `${count} productos`;
}

/** Desvanece el borde por el que la fila de chips tiene más contenido. */
function chipMask({ start, end }: { start: boolean; end: boolean }) {
  if (!start && !end) return undefined;
  const mask = `linear-gradient(to right, ${start ? "transparent, black 32px" : "black"}, ${end ? "black calc(100% - 32px), transparent" : "black"})`;
  return { maskImage: mask, WebkitMaskImage: mask };
}
