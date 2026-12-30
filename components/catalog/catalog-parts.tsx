"use client";

import { useState, type Ref } from "react";
import { ImageOff, Search } from "lucide-react";
import { cn } from "@/lib/utils";

/** Miniatura de la foto compartida del producto, o un marcador neutro. */
export function ProductThumb({
  productId,
  hasPhoto,
  compact = false,
  quietFallback = false,
  className,
  src,
}: {
  productId?: string;
  hasPhoto: boolean;
  compact?: boolean;
  quietFallback?: boolean;
  className?: string;
  /** URL autorizada de la foto cuando la vista no es de administración. */
  src?: string;
}) {
  const [failed, setFailed] = useState(false);
  const size = cn(
    "size-12 shrink-0 rounded-md",
    !compact && "min-[360px]:size-14",
    className,
  );
  if (!hasPhoto || failed || (!src && !productId)) {
    return (
      <span
        aria-hidden="true"
        className={cn(
          size,
          quietFallback
            ? "flex items-center justify-center bg-[#eee9df] text-[#6a6256]"
            : "flex items-center justify-center bg-surface-subtle text-ink-500",
        )}
      >
        {quietFallback ? (
          <span className="text-xs font-medium tracking-wide">Sin foto</span>
        ) : (
          <ImageOff className="size-5" />
        )}
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      alt=""
      src={src ?? `/api/productos/${productId}/foto`}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={cn(size, "bg-surface-subtle object-cover")}
    />
  );
}

/** Búsqueda local con etiqueta accesible e icono. */
export function CatalogSearch({
  id,
  label,
  placeholder = "Buscar producto",
  value,
  onChange,
  inputRef,
  className,
}: {
  id: string;
  label: string;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  inputRef?: Ref<HTMLInputElement>;
  className?: string;
}) {
  return (
    <div className={cn("relative", className)}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-500"
      />
      <input
        ref={inputRef}
        id={id}
        type="search"
        value={value}
        placeholder={placeholder}
        autoComplete="off"
        onChange={(event) => onChange(event.target.value)}
        className="h-12 w-full rounded-md border border-border-interactive bg-surface pr-4 pl-12 text-base text-foreground placeholder:text-ink-500"
      />
    </div>
  );
}
