import { useId, type ComponentProps } from "react";
import { formatMxn, spokenMxn } from "@/modules/charges/amount";
import { cn } from "@/lib/utils";

export type AmountDisplayProps = Omit<ComponentProps<"div">, "children"> & {
  /** Centavos enteros; `null` si todavía no hay un importe válido. */
  cents: number | null;
  /** Texto de apoyo sobre la cifra, p. ej. «Importe a cobrar». */
  label: string;
  /** Frase reconocida por voz (solo cuando el origen es voz). */
  transcript?: string;
  /**
   * `financial` es el bloque teal de G02: cifra dominante alineada a la
   * izquierda con «MXN» junto al importe. `card` es la tarjeta centrada.
   */
  variant?: "card" | "financial";
  /**
   * Edición en la propia cifra (solo `financial`): «$», campo con línea
   * inferior y «MXN». El texto se valida fuera con `parseAmountToCents`.
   */
  editor?: {
    value: string;
    onValueChange: (value: string) => void;
    error?: string;
    disabled?: boolean;
    autoFocus?: boolean;
  };
};

/**
 * Importe protagonista (DESIGN.md §6.3): `text-amount` con cifras tabulares,
 * 32 px en teléfonos muy angostos y nunca por debajo de 28 px. Si no hay importe
 * válido se muestra un guion, no «$0.00»: un cero podría confundirse con un
 * importe real.
 */
export function AmountDisplay({
  cents,
  label,
  transcript,
  variant = "card",
  editor,
  className,
  ...props
}: AmountDisplayProps) {
  const hasAmount = cents !== null;
  const financial = variant === "financial";
  const editing = financial && editor !== undefined;
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;

  return (
    <div
      className={cn(
        financial
          ? "flex flex-col gap-1 rounded-lg bg-financial px-5 py-4 text-on-financial"
          : "flex flex-col items-center gap-2 rounded-xl border border-border bg-surface px-4 py-8 text-center shadow-card",
        className,
      )}
      {...props}
    >
      <p
        className={cn(
          "font-semibold",
          financial ? "text-lg" : "text-base",
          financial ? "text-on-financial" : "text-muted-foreground",
        )}
      >
        {label}
      </p>
      {editing ? (
        <>
          <div className="flex items-baseline gap-2 text-amount-sm font-bold tabular-nums min-[360px]:text-amount">
            <span aria-hidden="true">$</span>
            <input
              type="text"
              inputMode="decimal"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="done"
              maxLength={14}
              placeholder="0.00"
              autoFocus={editor.autoFocus}
              disabled={editor.disabled}
              value={editor.value}
              onChange={(event) => editor.onValueChange(event.target.value)}
              aria-label="Importe a cobrar (MXN)"
              aria-invalid={editor.error ? true : undefined}
              aria-describedby={editor.error ? `${hintId} ${errorId}` : hintId}
              className="min-w-0 flex-1 rounded-none border-0 border-b-2 border-on-financial/70 bg-transparent p-0 pb-0.5 text-on-financial placeholder:text-on-financial/40 focus:border-on-financial focus-visible:shadow-none focus-visible:outline-none disabled:opacity-60"
            />
            <span aria-hidden="true" className="text-xl font-semibold">
              MXN
            </span>
          </div>
          <p id={hintId} className="text-sm text-on-financial/80">
            Escribe pesos y, si hace falta, centavos con punto. Ejemplo: 150.50
          </p>
          {editor.error ? (
            <p
              id={errorId}
              className="rounded-md bg-status-error-soft px-3 py-1.5 text-sm font-semibold text-status-error"
            >
              {editor.error}
            </p>
          ) : null}
        </>
      ) : (
        <p
          className={cn(
            "flex flex-wrap items-baseline gap-x-2 text-amount-sm font-bold tabular-nums break-words min-[360px]:text-amount",
            !financial && "justify-center",
            financial
              ? hasAmount
                ? "text-on-financial"
                : "text-on-financial/60"
              : hasAmount
                ? "text-foreground"
                : "text-ink-400",
          )}
        >
          <span aria-hidden="true">{hasAmount ? formatMxn(cents) : "—"}</span>
          {financial ? (
            <span aria-hidden="true" className="text-xl font-semibold">
              MXN
            </span>
          ) : null}
          {/* Lectores de pantalla: «150 pesos con 50 centavos», no símbolos sueltos. */}
          <span className="sr-only">
            {hasAmount ? spokenMxn(cents) : "Sin importe"}
          </span>
        </p>
      )}
      {financial ? null : (
        <p className="text-sm font-semibold text-muted-foreground">
          MXN · pesos mexicanos
        </p>
      )}
      {transcript ? (
        <p className="text-base text-muted-foreground">
          Escuchamos: <q>{transcript}</q>
        </p>
      ) : null}
    </div>
  );
}
