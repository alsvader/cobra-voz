import type { ReactNode } from "react";
import { CircleAlert, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Aviso de la tarea de cobro (G02): ícono, título en negrita y una sola idea.
 * Los errores se anuncian como `alert`; el resto como `status`.
 */
export function ChargeAlert({
  tone,
  title,
  children,
  className,
}: {
  tone: "error" | "warning";
  title: string;
  children: ReactNode;
  className?: string;
}) {
  const error = tone === "error";
  const Icon = error ? CircleAlert : TriangleAlert;

  return (
    <div
      role={error ? "alert" : "status"}
      aria-live={error ? "assertive" : "polite"}
      className={cn(
        "flex items-start gap-3 rounded-lg border p-4",
        error
          ? "border-status-error/20 bg-status-error-soft"
          : "border-status-warning/20 bg-status-warning-soft",
        className,
      )}
    >
      <Icon
        aria-hidden="true"
        className={cn(
          "size-7 shrink-0",
          error ? "text-status-error" : "text-status-warning",
        )}
      />
      <div className="flex min-w-0 flex-col gap-1">
        <p
          className={cn(
            "text-lg font-bold",
            error ? "text-status-error" : "text-status-warning",
          )}
        >
          {title}
        </p>
        <p className="text-base text-foreground">{children}</p>
      </div>
    </div>
  );
}
