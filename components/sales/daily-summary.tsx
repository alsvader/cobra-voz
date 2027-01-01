import { formatMxn } from "@/modules/charges/amount";
import { cn } from "@/lib/utils";

export type DailySummaryProps = {
  totalCents: number;
  count: number;
  /** P01 es compacto; P04 ocupa más. Ninguno dibuja una gráfica. */
  variant: "compact" | "full";
  scopeLabel?: string;
};

function countLabel(count: number): string {
  if (count === 1) return "1 pago confirmado";
  return `${count} pagos confirmados`;
}

/** Total del día comercial. $0.00 es un total real: no hubo pagos conciliados. */
export function DailySummary({
  totalCents,
  count,
  variant,
  scopeLabel,
}: DailySummaryProps) {
  const full = variant === "full";

  return (
    <section
      aria-label="Resumen de hoy"
      className={cn(
        "flex flex-col gap-1 rounded-lg border",
        full
          ? "border-transparent bg-[#214D4B] p-5 text-white sm:p-6"
          : "border-border bg-surface p-4",
      )}
    >
      <h2
        className={cn(
          "text-sm font-semibold",
          full ? "text-white" : "text-muted-foreground",
        )}
      >
        {full ? "Recibido hoy" : "Total cobrado hoy"}
      </h2>
      {full && scopeLabel ? (
        <p className="text-sm text-white/80">{scopeLabel}</p>
      ) : null}
      <p
        className={cn(
          "font-bold tabular-nums",
          full ? "text-white" : "text-foreground",
          full ? "text-amount" : "text-amount-sm",
        )}
      >
        {formatMxn(totalCents)}
      </p>
      <p className={cn("text-base", full ? "text-white" : "text-foreground")}>
        {countLabel(count)}
      </p>
    </section>
  );
}
