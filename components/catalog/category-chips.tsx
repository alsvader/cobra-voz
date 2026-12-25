"use client";

import { useEffect, useRef, useState } from "react";
import type { LucideIcon } from "lucide-react";
import { categoryIcon } from "@/components/catalog/category-icon";
import { cn } from "@/lib/utils";

/** Categorías presentes en una lista, ordenadas para los chips. */
export function categoriesOf(items: { category: string }[]): string[] {
  return [...new Set(items.map((item) => item.category))].sort((a, b) =>
    a.localeCompare(b, "es-MX"),
  );
}

/**
 * Fila de chips «Todos» + categorías con desplazamiento horizontal. Desvanece
 * el borde por el que hay más chips para que ninguno quede oculto sin aviso.
 */
export function CategoryChips({
  categories,
  selected,
  onSelect,
  className,
}: {
  categories: string[];
  selected: string | null;
  onSelect: (category: string | null) => void;
  className?: string;
}) {
  const rowRef = useRef<HTMLDivElement>(null);
  const [fade, setFade] = useState({ start: false, end: false });

  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const update = () =>
      setFade({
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

  if (categories.length === 0) return null;
  return (
    <div
      ref={rowRef}
      style={chipMask(fade)}
      className={cn(
        "-mx-4 -my-1 flex scroll-px-4 gap-2 overflow-x-auto overscroll-x-contain px-4 py-1 [scrollbar-width:none] min-[360px]:-mx-5 min-[360px]:scroll-px-5 min-[360px]:px-5 md:-mx-1 md:scroll-px-1 md:px-1 [&::-webkit-scrollbar]:hidden",
        className,
      )}
      role="group"
      aria-label="Categoría"
    >
      <Chip
        label="Todos"
        selected={selected == null}
        onClick={() => onSelect(null)}
      />
      {categories.map((name) => (
        <Chip
          key={name}
          label={name}
          icon={categoryIcon(name)}
          selected={selected === name}
          onClick={() => onSelect(name)}
        />
      ))}
    </div>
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
        event.currentTarget.scrollIntoView?.({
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

/** Desvanece el borde por el que la fila de chips tiene más contenido. */
function chipMask({ start, end }: { start: boolean; end: boolean }) {
  if (!start && !end) return undefined;
  const mask = `linear-gradient(to right, ${start ? "transparent, black 32px" : "black"}, ${end ? "black calc(100% - 32px), transparent" : "black"})`;
  return { maskImage: mask, WebkitMaskImage: mask };
}
