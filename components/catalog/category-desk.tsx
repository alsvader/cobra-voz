"use client";

import { Tags } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import { TextField } from "@/components/ui/text-field";

export function CategoryDesk({
  categories,
  error,
  draftName,
  createAction,
  renameAction,
}: {
  categories: { id: string; name: string; productCount: number }[];
  error: string | null;
  draftName: string;
  createAction: (formData: FormData) => void | Promise<void>;
  renameAction: (formData: FormData) => void | Promise<void>;
}) {
  return (
    <div className="flex flex-col gap-4 py-4">
      {error ? (
        <Notice tone="error" label="Revisa la categoría">
          {error}
        </Notice>
      ) : null}
      {categories.length === 0 ? (
        <EmptyState
          icon={Tags}
          title="Aún no tienes categorías"
          description="Agrégala aquí o al crear un producto."
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {categories.map((category) => (
            <li
              key={category.id}
              className="rounded-lg border border-border bg-surface px-4 py-3"
            >
              <form action={renameAction} className="flex flex-col gap-3">
                <input type="hidden" name="categoryId" value={category.id} />
                <TextField
                  label="Nombre"
                  name="name"
                  required
                  defaultValue={category.name}
                  autoComplete="off"
                />
                <p className="text-sm text-muted-foreground">
                  {productCountLabel(category.productCount)}
                </p>
                <Button type="submit" variant="secondary" size="md">
                  Guardar nombre
                </Button>
              </form>
            </li>
          ))}
        </ul>
      )}
      <form action={createAction} className="flex flex-col gap-4">
        <TextField
          label="Nueva categoría"
          name="name"
          required
          defaultValue={draftName}
          autoComplete="off"
        />
        <Button type="submit">Agregar categoría</Button>
      </form>
    </div>
  );
}

function productCountLabel(count: number): string {
  if (count === 0) return "Sin productos";
  if (count === 1) return "1 producto";
  return `${count} productos`;
}
