"use client";

import { useMemo, useRef, useState } from "react";
import { Pencil, Plus, SearchX, Tags } from "lucide-react";
import { CatalogSearch } from "@/components/catalog/catalog-parts";
import { categoryIcon } from "@/components/catalog/category-icon";
import { ShowMoreFooter, useShowMore } from "@/components/catalog/show-more";
import { Button, buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import { TextField } from "@/components/ui/text-field";
import { cn } from "@/lib/utils";

/**
 * Categorías del negocio (S13): el alta va primero por ser acción rápida y
 * en desktop comparte fila con el listado; la búsqueda filtra por nombre y
 * las filas compactas con conteo real y el icono de la categoría abren la
 * edición en línea. Sin eliminar ni fusión.
 */
export function CategoryDesk({
  categories,
  error,
  draftName,
  createAction,
  renameAction,
}: {
  categories: { id: string; name: string; productCount: number }[];
  error: string | null;
  draftName: string;
  createAction: (formData: FormData) => void | Promise<void>;
  renameAction: (formData: FormData) => void | Promise<void>;
}) {
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState(draftName);
  const [editingId, setEditingId] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const visible = useMemo(() => {
    const text = query.trim().toLocaleLowerCase("es-MX");
    if (!text) return categories;
    return categories.filter((category) =>
      category.name.toLocaleLowerCase("es-MX").includes(text),
    );
  }, [categories, query]);
  const filtered = query.trim() !== "";
  const { shown, containerRef, reset, showMore } = useShowMore(visible);

  function search(text: string) {
    setQuery(text);
    reset();
  }

  function clearSearch() {
    search("");
    searchRef.current?.focus();
  }

  return (
    <div className="flex flex-col gap-4">
      {error ? (
        <Notice tone="error" label="Revisa la categoría">
          {error}
        </Notice>
      ) : null}
      <div className="grid gap-4 xl:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] xl:items-start">
        <div className="flex flex-col gap-3 self-start rounded-lg border border-border bg-surface p-4">
          <form action={createAction} className="flex flex-col gap-3">
            <TextField
              label="Nueva categoría"
              name="name"
              required
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              autoComplete="off"
              labelClassName="text-lg font-bold"
            />
            <Button
              type="submit"
              size="lg"
              disabled={draft.trim() === ""}
              className="w-full px-6 font-bold text-lg md:w-auto md:self-start xl:w-full"
            >
              <Plus aria-hidden="true" />
              Agregar categoría
            </Button>
          </form>
        </div>
        {categories.length === 0 ? (
          <EmptyState
            icon={Tags}
            title="Aún no tienes categorías"
            description="Agrégala aquí o al crear un producto."
            className="rounded-lg border border-border bg-surface"
          />
        ) : (
          <div className="flex flex-col gap-4 md:rounded-lg md:border md:border-border md:bg-surface md:p-4">
            <CatalogSearch
              id="buscar-categorias"
              label="Buscar categorías"
              placeholder="Buscar categoría"
              value={query}
              onChange={search}
              inputRef={searchRef}
              className="lg:max-w-md"
            />
            <p className="sr-only" aria-live="polite">
              {filtered ? categoryCount(visible.length) : ""}
            </p>
            {visible.length === 0 ? (
              <EmptyState
                icon={SearchX}
                title="Ninguna categoría coincide"
                description="Prueba con otro nombre. Las categorías no cambiaron."
                className="rounded-lg border border-border bg-surface md:border-0 md:py-8"
                action={
                  <button
                    type="button"
                    onClick={clearSearch}
                    className={buttonVariants({
                      variant: "outline",
                      size: "md",
                    })}
                  >
                    Limpiar búsqueda
                  </button>
                }
              />
            ) : (
              <div ref={containerRef} className="flex flex-col gap-4">
                <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface">
                  {shown.map((category, index) => {
                    const open = editingId === category.id;
                    const Icon = categoryIcon(category.name);
                    return (
                      <li key={category.id} className="bg-surface">
                        <div className="flex items-center gap-1 pr-2">
                          <Icon
                            aria-hidden="true"
                            className="ml-3 size-5 shrink-0 text-primary"
                          />
                          <button
                            type="button"
                            data-row={index}
                            aria-expanded={open}
                            onClick={() =>
                              setEditingId(open ? null : category.id)
                            }
                            className="flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-md px-2 py-3 text-left transition-colors duration-150 hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus"
                          >
                            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                              <span className="text-base font-bold break-words text-foreground">
                                {category.name}
                              </span>
                              <span className="text-sm text-ink-500">
                                {productCountLabel(category.productCount)}
                              </span>
                            </span>
                            <Pencil
                              aria-hidden="true"
                              className={cn(
                                "size-4 shrink-0 text-ink-500 transition-colors duration-150",
                                open && "text-primary",
                              )}
                            />
                          </button>
                        </div>
                        {open ? (
                          <form
                            action={renameAction}
                            className="flex flex-col gap-3 border-t border-border px-3 py-3"
                          >
                            <input
                              type="hidden"
                              name="categoryId"
                              value={category.id}
                            />
                            <TextField
                              label="Nombre"
                              name="name"
                              required
                              defaultValue={category.name}
                              autoComplete="off"
                              autoFocus
                            />
                            <div className="flex flex-wrap gap-2">
                              <Button type="submit" size="md">
                                Guardar nombre
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="md"
                                onClick={() => setEditingId(null)}
                              >
                                Cancelar
                              </Button>
                            </div>
                          </form>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
                <ShowMoreFooter
                  shown={shown.length}
                  total={visible.length}
                  noun={categoryCount}
                  onShowMore={showMore}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function productCountLabel(count: number): string {
  if (count === 0) return "Sin productos";
  if (count === 1) return "1 producto";
  return `${count} productos`;
}

function categoryCount(count: number): string {
  return count === 1 ? "1 categoría" : `${count} categorías`;
}
