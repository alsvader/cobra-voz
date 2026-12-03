"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { ROUTES } from "@/lib/routes";

type RenameResult = { ok: true; name: string } | { ok: false; error: string };

type EnabledResult =
  { ok: true; switched: boolean } | { ok: false; error: string };

const linkClass =
  "inline-flex h-12 items-center text-sm font-semibold text-teal-700 underline-offset-4 hover:text-teal-600 hover:underline disabled:opacity-60";

export function ManagedEntityRow({
  id,
  name,
  isActive,
  disabled,
  idField,
  desde,
  activeLabel,
  disabledLabel,
  useLabel,
  nameLabel,
  invalidNameMessage,
  nameTakenMessage,
  missingMessage,
  lastEnabledMessage,
  disableTitle,
  disableDescription,
  disableActiveDescription,
  switchAction,
  renameAction,
  setEnabledAction,
}: {
  id: string;
  name: string;
  isActive: boolean;
  disabled: boolean;
  idField: "merchantId" | "branchId";
  desde: string;
  activeLabel: string;
  disabledLabel: string;
  useLabel: string;
  nameLabel: string;
  invalidNameMessage: string;
  nameTakenMessage: string;
  missingMessage: string;
  lastEnabledMessage: string;
  disableTitle: string;
  disableDescription: string;
  disableActiveDescription: string;
  switchAction: (formData: FormData) => Promise<void>;
  renameAction: (formData: FormData) => Promise<RenameResult>;
  setEnabledAction: (formData: FormData) => Promise<EnabledResult>;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name);
  const [saved, setSaved] = useState(name);
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function message(code: string) {
    if (code === "invalid_name") return invalidNameMessage;
    if (code === "name_taken") return nameTakenMessage;
    if (code === "last_enabled") return lastEnabledMessage;
    return missingMessage;
  }

  function startEditing() {
    setDraft(saved);
    setError(null);
    setEditing(true);
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData();
    formData.set(idField, id);
    formData.set("name", draft);
    startTransition(async () => {
      const result = await renameAction(formData);
      if (!result.ok) {
        setError(message(result.error));
        return;
      }
      setSaved(result.name);
      setDraft(result.name);
      setError(null);
      setEditing(false);
      router.refresh();
    });
  }

  function changeEnabled(enabled: boolean) {
    const formData = new FormData();
    formData.set(idField, id);
    formData.set("enabled", enabled ? "true" : "false");
    startTransition(async () => {
      const result = await setEnabledAction(formData);
      if (!result.ok) {
        setError(message(result.error));
        setConfirmOpen(false);
        return;
      }
      setError(null);
      setConfirmOpen(false);
      if (result.switched) router.push(ROUTES.app);
      else router.refresh();
    });
  }

  const status = disabled ? disabledLabel : isActive ? activeLabel : null;

  return (
    <li className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-card">
      {editing ? (
        <form className="flex flex-col gap-3" noValidate onSubmit={save}>
          <TextField
            label={nameLabel}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            autoComplete="organization"
            required
            error={error ?? undefined}
          />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="md" disabled={pending}>
              Guardar
            </Button>
            <Button
              type="button"
              variant="outline"
              size="md"
              disabled={pending}
              onClick={() => {
                setDraft(saved);
                setError(null);
                setEditing(false);
              }}
            >
              Cancelar
            </Button>
          </div>
        </form>
      ) : (
        <>
          <div className="flex items-center justify-between gap-3">
            <p
              className={
                disabled
                  ? "min-w-0 truncate text-base font-semibold text-muted-foreground"
                  : "min-w-0 truncate text-base font-semibold text-foreground"
              }
            >
              {saved}
            </p>
            {status ? (
              <span
                className={
                  disabled
                    ? "shrink-0 text-sm font-semibold text-muted-foreground"
                    : "shrink-0 text-sm font-semibold text-teal-700"
                }
              >
                {status}
              </span>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              className={linkClass}
              onClick={startEditing}
              disabled={pending}
            >
              Editar
            </button>
            {disabled ? (
              <button
                type="button"
                className={linkClass}
                disabled={pending}
                onClick={() => changeEnabled(true)}
              >
                Habilitar
              </button>
            ) : (
              <button
                type="button"
                className={linkClass}
                disabled={pending}
                onClick={() => {
                  setError(null);
                  setConfirmOpen(true);
                }}
              >
                Deshabilitar
              </button>
            )}
            {!disabled && !isActive ? (
              <form action={switchAction}>
                <input type="hidden" name={idField} value={id} />
                <input type="hidden" name="desde" value={desde} />
                <button
                  type="submit"
                  className={buttonVariants({ variant: "outline", size: "md" })}
                >
                  {useLabel}
                </button>
              </form>
            ) : null}
          </div>
          {error ? (
            <p role="alert" className="text-sm font-semibold text-status-error">
              {error}
            </p>
          ) : null}
        </>
      )}
      <ConfirmDialog
        open={confirmOpen}
        title={disableTitle}
        description={
          isActive
            ? `${disableDescription} ${disableActiveDescription}`
            : disableDescription
        }
        confirmLabel="Deshabilitar"
        cancelLabel="Cancelar"
        busy={pending}
        onConfirm={() => changeEnabled(false)}
        onCancel={() => {
          if (!pending) setConfirmOpen(false);
        }}
      />
    </li>
  );
}
