"use client";

import { useEffect, useId, useRef, type ComponentType } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type ConfirmDialogProps = {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel: string;
  /** Acción en curso: bloquea ambos botones y el cierre con Escape. */
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  /** Ícono opcional sobre el título. */
  icon?: ComponentType<{ className?: string; strokeWidth?: number }>;
  /** `lg` sube título, texto y botones (tarea de cobro, G02). */
  scale?: "md" | "lg";
  /** Estilos adicionales para ambas acciones, aplicados por la pantalla. */
  buttonClassName?: string;
  /** Presentación específica para vaciar el carrito público. */
  cartClear?: boolean;
};

/**
 * Confirmación modal (DESIGN.md §6.8) sobre `<dialog>` nativo: el navegador
 * aporta el foco atrapado, Escape y la inertización del fondo. El foco inicial
 * va a la opción segura («cancelar»), no a la que ejecuta la acción.
 */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  busy = false,
  onConfirm,
  onCancel,
  icon: Icon,
  scale = "md",
  buttonClassName,
  cartClear = false,
}: ConfirmDialogProps) {
  const large = scale === "lg";
  const ref = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      // Foco inicial explícito en la opción segura (React no emite `autofocus`).
      cancelRef.current?.focus();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      role="alertdialog"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={(event) => {
        // Escape: se resuelve con el estado de React, no con el del navegador.
        event.preventDefault();
        if (!busy) onCancel();
      }}
      className={cn(
        "m-auto w-[calc(100%-2rem)] rounded-xl border border-border bg-surface text-foreground shadow-card backdrop:bg-black/50",
        cartClear
          ? "max-w-md rounded-2xl border-[#e4dfd6] bg-[#f8f5ef] p-6 sm:p-8"
          : large
            ? "max-w-md p-6"
            : "max-w-sm p-5",
      )}
    >
      <div
        className={cn(
          "flex flex-col gap-4",
          (large || cartClear) && "items-center text-center",
        )}
      >
        {Icon ? (
          cartClear ? (
            <span className="flex size-14 items-center justify-center rounded-full bg-status-error-soft text-status-error">
              <Icon aria-hidden="true" className="size-7" strokeWidth={1.75} />
            </span>
          ) : (
            <Icon
              aria-hidden="true"
              className="size-14 text-primary"
              strokeWidth={1.5}
            />
          )
        ) : null}
        <h2
          id={titleId}
          className={cn(
            "font-bold",
            cartClear
              ? "text-2xl leading-tight text-[#173b38]"
              : large
                ? "text-2xl"
                : "text-xl",
          )}
        >
          {title}
        </h2>
        <p
          id={descriptionId}
          className={cn(
            "text-muted-foreground",
            cartClear ? "text-base leading-6" : large ? "text-lg" : "text-base",
          )}
        >
          {description}
        </p>
        <div
          className={cn(
            "flex w-full flex-col gap-3",
            cartClear && "mt-1 sm:flex-row-reverse",
          )}
        >
          <Button
            size={large ? "lg" : "md"}
            variant={cartClear ? "destructive" : "primary"}
            className={cn(
              "w-full",
              large && "text-lg font-bold",
              buttonClassName,
            )}
            onClick={onConfirm}
            disabled={busy}
          >
            {confirmLabel}
          </Button>
          <Button
            variant="outline"
            size={large ? "lg" : "md"}
            className={cn(
              "w-full",
              large && "text-lg font-bold",
              buttonClassName,
            )}
            onClick={onCancel}
            disabled={busy}
            ref={cancelRef}
          >
            {cancelLabel}
          </Button>
        </div>
      </div>
    </dialog>
  );
}
