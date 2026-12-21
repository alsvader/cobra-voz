"use client";

import { useState, type FormEvent } from "react";
import { useFormStatus } from "react-dom";
import { Store } from "lucide-react";
import { createBranchAction } from "@/app/(aplicacion)/sucursales/actions";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { TextField } from "@/components/ui/text-field";
import { BRANCH_NAME_MESSAGE } from "@/modules/branches/service";
import { merchantNameSchema } from "@/modules/merchant/name";

function SubmitButton({ empty }: { empty: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      size="lg"
      disabled={pending || empty}
      aria-busy={pending || undefined}
      className="text-lg font-bold"
    >
      Crear sucursal
    </Button>
  );
}

export function NewBranchForm({
  defaultName,
  error,
  desde,
  merchantName,
}: {
  defaultName: string;
  error: string | null;
  desde: string;
  merchantName: string;
}) {
  const [name, setName] = useState(defaultName);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const empty = name.trim().length === 0;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    if (merchantNameSchema.safeParse(name).success) {
      setFieldError(null);
      return;
    }
    event.preventDefault();
    setFieldError(BRANCH_NAME_MESSAGE);
    const input = event.currentTarget.elements.namedItem("name");
    if (input instanceof HTMLInputElement) input.focus();
  }

  return (
    <form
      action={createBranchAction}
      onSubmit={handleSubmit}
      className="flex flex-col gap-8"
      noValidate
    >
      {error ? (
        <Notice tone="error" label="No se creó la sucursal">
          {error}
        </Notice>
      ) : null}
      <input type="hidden" name="desde" value={desde} />
      <div className="flex items-center gap-3 rounded-md border border-border bg-surface p-3">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
          <Store
            aria-hidden="true"
            className="size-6 shrink-0"
            strokeWidth={1.75}
          />
        </span>
        <p className="min-w-0 break-words text-lg font-bold text-foreground">
          <span className="sr-only">Negocio: </span>
          {merchantName}
        </p>
      </div>
      <TextField
        label="Nombre de la sucursal"
        labelClassName="font-bold"
        name="name"
        placeholder="Ej. Sucursal Norte"
        autoComplete="organization"
        autoFocus
        required
        value={name}
        error={fieldError ?? undefined}
        onChange={(event) => {
          setName(event.target.value);
          if (fieldError) setFieldError(null);
        }}
      />
      <SubmitButton empty={empty} />
    </form>
  );
}
