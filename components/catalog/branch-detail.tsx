"use client";

import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type BranchPanel = {
  id: string;
  name: string;
  offer: ReactNode;
  inventory: ReactNode;
};

export function BranchDetail({
  branches,
  initialBranchId,
}: {
  branches: BranchPanel[];
  initialBranchId: string;
}) {
  const [selected, setSelected] = useState(initialBranchId);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    function followAnchor() {
      const id = window.location.hash.slice(1);
      const match = /^(?:oferta|existencias)-(.+)$/.exec(id);
      if (!match || !branches.some((branch) => branch.id === match[1])) return;
      setSelected(match[1]);
      clearTimeout(timer);
      timer = setTimeout(
        () => document.getElementById(id)?.scrollIntoView({ block: "start" }),
        200,
      );
    }
    followAnchor();
    window.addEventListener("hashchange", followAnchor);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("hashchange", followAnchor);
    };
  }, [branches]);

  if (!branches.length) return null;
  return (
    <section
      className="flex min-w-0 flex-col gap-4"
      aria-label="Configuración por sucursal"
    >
      <div className="rounded-lg border border-border bg-surface p-4">
        <h2 className="text-xl font-bold text-foreground">
          Sucursales y existencias
        </h2>
        <div
          className="mt-4 flex flex-wrap gap-2"
          aria-label="Seleccionar sucursal"
        >
          {branches.map((branch) => (
            <button
              key={branch.id}
              type="button"
              aria-pressed={selected === branch.id}
              onClick={() => setSelected(branch.id)}
              className={cn(
                "min-h-12 flex-1 rounded-md border px-4 text-base font-bold transition-colors",
                selected === branch.id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-surface text-foreground hover:bg-muted",
              )}
            >
              {branch.name}
            </button>
          ))}
        </div>
        {branches.map((branch) => (
          <div
            key={branch.id}
            hidden={selected !== branch.id}
            className="mt-4 border-t border-border pt-4"
          >
            {branch.offer}
          </div>
        ))}
      </div>
      {branches.map((branch) => (
        <div key={branch.id} hidden={selected !== branch.id}>
          {branch.inventory}
        </div>
      ))}
    </section>
  );
}
