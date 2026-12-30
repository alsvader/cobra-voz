"use client";

import { useId, useState } from "react";
import { Snowflake } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Notice } from "@/components/ui/notice";

export function FestiveMenuSwitch({
  initialEnabled,
}: {
  initialEnabled: boolean;
}) {
  const labelId = useId();
  const descriptionId = useId();
  const [enabled, setEnabled] = useState(initialEnabled);
  const [status, setStatus] = useState<"idle" | "saving" | "error">("idle");

  async function change(next: boolean) {
    const previous = enabled;
    setEnabled(next);
    setStatus("saving");
    try {
      const response = await fetch("/api/configuracion/menu-festivo", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: next }),
      });
      if (!response.ok) throw new Error("save_failed");
      const saved: { enabled: boolean } = await response.json();
      setEnabled(saved.enabled);
      setStatus("idle");
    } catch {
      setEnabled(previous);
      setStatus("error");
    }
  }

  return (
    <section aria-labelledby={labelId} className="flex flex-col gap-2">
      <h2 className="text-lg font-bold">Apariencia del menú público</h2>
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-card">
        <div className="flex items-center justify-between gap-4">
          <div className="flex min-w-0 items-start gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <Snowflake aria-hidden="true" className="size-5" />
            </span>
            <div className="flex flex-col gap-1">
              <span id={labelId} className="font-semibold">
                Diseño festivo
              </span>
              <span
                id={descriptionId}
                className="text-sm text-muted-foreground"
              >
                Agrega decoración y copos de nieve a tu menú público.
              </span>
            </div>
          </div>
          <Switch
            checked={enabled}
            onCheckedChange={change}
            disabled={status === "saving"}
            aria-labelledby={labelId}
            aria-describedby={descriptionId}
          />
        </div>
        {status === "error" && (
          <Notice tone="error" label="No se guardó">
            Revisa tu conexión e inténtalo de nuevo.
          </Notice>
        )}
      </div>
    </section>
  );
}
