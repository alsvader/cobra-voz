"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Filas por tanda: «Mostrar más» agrega otra igual. */
export const PAGE_SIZE = 30;

/**
 * Corta una lista ya filtrada en tandas. Al pedir más, el foco pasa a la
 * primera fila nueva visible (`data-row`), para no perder el lugar.
 */
export function useShowMore<T>(items: T[]) {
  const [limit, setLimit] = useState(PAGE_SIZE);
  const containerRef = useRef<HTMLDivElement>(null);
  const focusRow = useRef<number | null>(null);
  const showMoreAutomatically = useCallback(() => {
    setLimit((current) => current + PAGE_SIZE);
  }, []);

  useEffect(() => {
    if (focusRow.current == null) return;
    const rows = [
      ...(containerRef.current?.querySelectorAll<HTMLElement>(
        `[data-row="${focusRow.current}"]`,
      ) ?? []),
    ];
    focusRow.current = null;
    (rows.find((row) => row.offsetParent !== null) ?? rows[0])?.focus();
  }, [limit]);

  return {
    shown: items.slice(0, limit),
    containerRef,
    reset: () => setLimit(PAGE_SIZE),
    showMoreAutomatically,
    showMore: () => {
      focusRow.current = limit;
      setLimit(limit + PAGE_SIZE);
    },
  };
}

export function ShowMoreFooter({
  shown,
  total,
  noun,
  onShowMore,
}: {
  shown: number;
  total: number;
  noun: (count: number) => string;
  onShowMore: () => void;
}) {
  if (total <= PAGE_SIZE) return null;
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <p className="text-sm text-ink-500">
        Mostrando {shown} de {noun(total)}
      </p>
      {shown < total ? (
        <button
          type="button"
          onClick={onShowMore}
          className={cn(
            buttonVariants({ variant: "outline", size: "md" }),
            "w-full min-[390px]:w-auto",
          )}
        >
          Mostrar más
        </button>
      ) : null}
    </div>
  );
}
