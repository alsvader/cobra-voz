"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Pencil } from "lucide-react";
import { Notice } from "@/components/ui/notice";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import {
  MERCHANT_NAME_MESSAGE,
  merchantNameSchema,
} from "@/modules/merchant/name";

const linkClass =
  "inline-flex min-h-11 shrink-0 items-center text-sm font-semibold text-teal-700 underline-offset-4 hover:text-teal-600 hover:underline disabled:opacity-60";

const editClass =
  "inline-flex min-h-11 shrink-0 items-center gap-2 rounded-md border border-teal-600 px-3 text-sm font-semibold text-teal-700 hover:bg-secondary disabled:opacity-60";

type ProfileResponse = {
  name: string;
};

/**
 * Nombre del comercio en A02. En reposo es texto; «Editar» lo vuelve un
 * formulario. La cuenta receptora no se toca aquí.
 */
export function MerchantNameField({ name }: { name: string }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(name);
  const [draft, setDraft] = useState(name);
  const [error, setError] = useState<string | null>(null);
  const [networkError, setNetworkError] = useState(false);
  const [saving, setSaving] = useState(false);

  function startEditing() {
    setDraft(saved);
    setError(null);
    setNetworkError(false);
    setEditing(true);
  }

  function cancelEditing() {
    setDraft(saved);
    setError(null);
    setNetworkError(false);
    setEditing(false);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = merchantNameSchema.safeParse(draft);
    if (!parsed.success) {
      setError(MERCHANT_NAME_MESSAGE);
      setNetworkError(false);
      return;
    }

    if (parsed.data === saved) {
      setError(null);
      setNetworkError(false);
      setEditing(false);
      return;
    }

    setSaving(true);
    setError(null);
    setNetworkError(false);
    try {
      const response = await fetch("/api/merchant", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: parsed.data }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        if (
          (response.status === 400 || response.status === 409) &&
          body?.error?.message
        ) {
          setError(body.error.message);
        } else {
          setNetworkError(true);
        }
        return;
      }

      const profile = (await response.json()) as ProfileResponse;
      setSaved(profile.name);
      setDraft(profile.name);
      setEditing(false);
      router.refresh();
    } catch {
      setNetworkError(true);
    } finally {
      setSaving(false);
    }
  }

  if (!editing) {
    return (
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <dt className="text-sm text-muted-foreground">Nombre</dt>
          <dd className="break-words text-base font-semibold text-foreground">
            {saved}
          </dd>
        </div>
        <button type="button" onClick={startEditing} className={editClass}>
          <Pencil
            aria-hidden="true"
            className="size-4 shrink-0"
            strokeWidth={1.75}
          />
          Editar
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <TextField
            label="Nombre"
            name="name"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            autoComplete="organization"
            autoFocus
            disabled={saving}
            error={error ?? undefined}
          />
        </div>
        <button
          type="button"
          onClick={cancelEditing}
          className={linkClass}
          disabled={saving}
        >
          Cancelar
        </button>
      </div>
      <Button type="submit" size="md" disabled={saving}>
        Guardar
      </Button>
      {networkError ? (
        <Notice tone="error" label="No se guardó">
          No pudimos guardar el nombre. Revisa tu conexión e inténtalo de nuevo.
        </Notice>
      ) : null}
    </form>
  );
}
