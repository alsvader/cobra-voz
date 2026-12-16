"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { productPath } from "@/lib/routes";

export type InventoryRow = {
  productId: string;
  name: string;
  photoObjectKey: string | null;
  trackStock: boolean;
  quantityOnHand: number | null;
  soldOut: boolean;
};

export function InventoryList({
  rows,
  branchId,
}: {
  rows: InventoryRow[];
  branchId: string;
}) {
  const [query, setQuery] = useState("");
  const visible = useMemo(() => {
    const text = query.trim().toLocaleLowerCase("es-MX");
    if (!text) return rows;
    return rows.filter((row) =>
      row.name.toLocaleLowerCase("es-MX").includes(text),
    );
  }, [rows, query]);

  return (
    <div className="flex flex-col gap-4">
      <label className="flex flex-col gap-2 text-sm font-semibold">
        Buscar productos
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="h-12 rounded-md border border-border bg-surface px-4 text-base font-normal"
        />
      </label>
      {visible.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Ningún producto coincide. El inventario no cambió.
        </p>
      ) : (
        <>
          <ul className="flex flex-col gap-3 lg:hidden">
            {visible.map((row) => (
              <li key={row.productId}>
                <InventoryCard row={row} branchId={branchId} />
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto lg:block">
            <table className="w-full min-w-[40rem] border-separate border-spacing-y-2 text-left">
              <thead>
                <tr className="text-sm text-ink-500">
                  <th className="px-3 font-semibold">Producto</th>
                  <th className="px-3 font-semibold">Existencias</th>
                  <th className="px-3 font-semibold">Acción</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((row) => (
                  <tr key={row.productId} className="bg-surface">
                    <td className="rounded-l-lg border border-r-0 border-border px-3 py-3">
                      <span className="flex items-center gap-3 font-semibold">
                        <Thumb row={row} />
                        {row.name}
                      </span>
                    </td>
                    <td className="border-y border-border px-3">
                      <Stock row={row} />
                    </td>
                    <td className="rounded-r-lg border border-l-0 border-border px-3 py-3">
                      <StockLink row={row} branchId={branchId} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

function InventoryCard({
  row,
  branchId,
}: {
  row: InventoryRow;
  branchId: string;
}) {
  return (
    <article className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface px-4 py-3">
      <span className="flex min-w-0 items-center gap-3">
        <Thumb row={row} />
        <span className="min-w-0">
          <span className="block truncate text-base font-semibold">{row.name}</span>
          <Stock row={row} />
        </span>
      </span>
      <StockLink row={row} branchId={branchId} />
    </article>
  );
}

function Stock({ row }: { row: InventoryRow }) {
  if (!row.trackStock || row.quantityOnHand == null) {
    return (
      <span className="text-sm text-muted-foreground">Sin control de unidades</span>
    );
  }
  return (
    <span className="inline-flex items-center gap-2 tabular-nums">
      {row.quantityOnHand}
      {row.soldOut ? (
        <span className="text-sm font-semibold text-status-error">Agotado</span>
      ) : null}
    </span>
  );
}

function StockLink({ row, branchId }: { row: InventoryRow; branchId: string }) {
  const tracked = row.trackStock && row.quantityOnHand != null;
  const href = `${productPath(row.productId)}#${tracked ? "existencias" : "oferta"}-${branchId}`;
  return (
    <Link
      href={href}
      className={buttonVariants({
        variant: tracked ? "primary" : "outline",
        size: "md",
      })}
    >
      {tracked ? "Ajustar" : "Configurar"}
    </Link>
  );
}

function Thumb({ row }: { row: InventoryRow }) {
  if (!row.photoObjectKey) {
    return (
      <span
        aria-hidden="true"
        className="size-12 shrink-0 rounded-md bg-surface-subtle"
      />
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      alt=""
      src={`/api/productos/${row.productId}/foto`}
      className="size-12 shrink-0 rounded-md object-cover"
    />
  );
}
