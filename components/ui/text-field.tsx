import { useId, type ComponentProps } from "react";
import { cn } from "@/lib/utils";

export type TextFieldProps = Omit<ComponentProps<"input">, "id"> & {
  /** Label real y visible (DESIGN.md §9.8: nunca solo placeholder). */
  label: string;
  /** Mensaje de error descriptivo, debajo del campo. */
  error?: string;
  hint?: string;
  /** Añade «(opcional)» junto a la etiqueta, fuera del nombre accesible del campo. */
  optional?: boolean;
  /** Contador dentro del campo, p. ej. «3/7». */
  counter?: string;
  /** Sufijo fijo dentro del campo, p. ej. «MXN». */
  suffix?: string;
  /** `lg` sube etiqueta y campo (formularios de tarea enfocada). */
  scale?: "md" | "lg";
  /** Clases extra para la etiqueta, p. ej. más peso. */
  labelClassName?: string;
};

export function TextField({
  label,
  error,
  hint,
  optional,
  counter,
  suffix,
  scale = "md",
  labelClassName,
  className,
  ...props
}: TextFieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const optionalId = `${id}-optional`;
  const describedBy =
    [optional && optionalId, hint && hintId, error && errorId]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-baseline gap-x-1.5">
        <label
          htmlFor={id}
          className={cn(
            "font-semibold text-foreground",
            scale === "lg" ? "text-lg font-bold" : "text-base",
            labelClassName,
          )}
        >
          {label}
        </label>
        {optional ? (
          <span
            id={optionalId}
            className={cn(
              "text-muted-foreground",
              scale === "lg" ? "text-lg" : "text-base",
            )}
          >
            (opcional)
          </span>
        ) : null}
      </div>
      <div className="relative">
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            "w-full rounded-md border bg-surface px-4 text-foreground",
            scale === "lg" ? "h-14 text-lg" : "h-12 text-base",
            "placeholder:text-ink-400 disabled:opacity-60",
            error ? "border-status-error" : "border-border",
            (counter || suffix) && "pr-16",
            className,
          )}
          {...props}
        />
        {counter ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-sm tabular-nums text-ink-500"
          >
            {counter}
          </span>
        ) : null}
        {suffix ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-base text-ink-500"
          >
            {suffix}
          </span>
        ) : null}
      </div>
      {hint ? (
        <p id={hintId} className="text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="text-sm font-semibold text-status-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}
