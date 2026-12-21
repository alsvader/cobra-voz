"use client";

import { useState, type FormEvent } from "react";
import { useFormStatus } from "react-dom";
import { createMerchantAction } from "@/app/(aplicacion)/negocios/actions";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { TextField } from "@/components/ui/text-field";
import {
  MERCHANT_NAME_MESSAGE,
  merchantNameSchema,
} from "@/modules/merchant/name";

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
      Crear negocio
    </Button>
  );
}

export function NewMerchantForm({
  defaultName,
  error,
  desde,
}: {
  defaultName: string;
  error: string | null;
  desde: string;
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
    setFieldError(MERCHANT_NAME_MESSAGE);
    const input = event.currentTarget.elements.namedItem("name");
    if (input instanceof HTMLInputElement) input.focus();
  }

  return (
    <form
      action={createMerchantAction}
      onSubmit={handleSubmit}
      className="flex flex-col gap-8"
      noValidate
    >
      {error ? (
        <Notice tone="error" label="No se creó el negocio">
          {error}
        </Notice>
      ) : null}
      <input type="hidden" name="desde" value={desde} />
      <TextField
        label="Nombre del negocio"
        labelClassName="font-bold"
        name="name"
        placeholder="Ej. Café Central"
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
