"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type Branch = { id: string; name: string; content: ReactNode };

export function MenuBranchSelector({
  branches,
  initialBranchId,
}: {
  branches: Branch[];
  initialBranchId: string;
}) {
  const [selected, setSelected] = useState(initialBranchId);
  return (
    <section
      aria-label="Configuración por sucursal"
      className="flex min-w-0 flex-col gap-4 rounded-lg border border-border bg-surface p-4 md:p-6"
    >
      <h2 className="text-xl font-bold">Sucursales</h2>
      <div className="flex flex-col gap-4 xl:grid xl:grid-cols-[minmax(0,13rem)_minmax(0,1fr)] xl:items-start xl:gap-6">
        <div
          className="flex flex-wrap gap-2 xl:flex-col"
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
            className={selected === branch.id ? "block" : "hidden"}
          >
            {branch.content}
          </div>
        ))}
      </div>
      {branches.length === 0 ? (
        <p className="text-base text-muted-foreground">
          No hay sucursales disponibles.
        </p>
      ) : null}
    </section>
  );
}
