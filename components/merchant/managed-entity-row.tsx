"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  useTransition,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { useRouter } from "next/navigation";
import { useFormStatus } from "react-dom";
import { Ban, Ellipsis, LogIn, Pencil, RefreshCw, Store } from "lucide-react";
import { CashRegisterIcon } from "@/components/shell/cash-register-icon";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { TextField } from "@/components/ui/text-field";
import { cn } from "@/lib/utils";
import { ROUTES } from "@/lib/routes";

type RenameResult = { ok: true; name: string } | { ok: false; error: string };

type EnabledResult =
  { ok: true; switched: boolean } | { ok: false; error: string };

const actionClass =
  "inline-flex min-h-11 items-center gap-2 rounded-md text-base font-medium text-foreground transition-colors duration-150 hover:bg-surface-subtle disabled:pointer-events-none disabled:opacity-60";

const menuItemClass =
  "flex min-h-11 w-full items-center gap-2 rounded-md px-3 text-left text-base font-medium hover:bg-surface-subtle disabled:pointer-events-none disabled:opacity-60";

function SwitchSubmit({
  label,
  adaptive,
}: {
  label: string;
  adaptive: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending || undefined}
      className={cn(
        actionClass,
        "w-full justify-start px-2",
        adaptive && "md:w-auto md:justify-center md:px-3",
      )}
    >
      <LogIn
        aria-hidden="true"
        className="size-5 shrink-0"
        strokeWidth={1.75}
      />
      {label}
    </button>
  );
}

export function ManagedEntityRow({
  id,
  name,
  isActive,
  disabled,
  idField,
  desde,
  enabledLabel,
  disabledLabel,
  inUseLabel = "En uso",
  useLabel,
  reactivateLabel = "Reactivar",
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
  adaptive = false,
}: {
  id: string;
  name: string;
  isActive: boolean;
  disabled: boolean;
  idField: "merchantId" | "branchId";
  desde: string;
  enabledLabel: string;
  disabledLabel: string;
  inUseLabel?: string;
  useLabel: string;
  reactivateLabel?: string;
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
  /** En tablet/escritorio la card pasa a fila dentro del panel del listado. */
  adaptive?: boolean;
}) {
  const router = useRouter();
  const menuId = useId();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name);
  const [saved, setSaved] = useState(name);
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const menuContainerRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const editButtonRef = useRef<HTMLButtonElement>(null);
  const disableButtonRef = useRef<HTMLButtonElement>(null);
  const returnFocusRef = useRef<"edit" | "menu" | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const container = menuContainerRef.current;
    container?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();

    function handlePointerDown(event: PointerEvent) {
      if (!container?.contains(event.target as Node)) setMenuOpen(false);
    }
    function handleEscape(event: globalThis.KeyboardEvent) {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
      menuButtonRef.current?.focus();
    }
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (editing || pending || !returnFocusRef.current) return;
    const target = returnFocusRef.current;
    returnFocusRef.current = null;
    if (target === "menu") menuButtonRef.current?.focus();
    else editButtonRef.current?.focus();
  }, [editing, pending]);

  function message(code: string) {
    if (code === "invalid_name") return invalidNameMessage;
    if (code === "name_taken") return nameTakenMessage;
    if (code === "last_enabled") return lastEnabledMessage;
    return missingMessage;
  }

  function startEditing(trigger: "edit" | "menu") {
    returnFocusRef.current = trigger;
    setMenuOpen(false);
    setDraft(saved);
    setError(null);
    setEditing(true);
  }

  function cancelEditing() {
    setDraft(saved);
    setError(null);
    setEditing(false);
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

  function openConfirm(trigger?: HTMLElement | null) {
    if (trigger && trigger !== document.activeElement) trigger.focus();
    setMenuOpen(false);
    setError(null);
    setConfirmOpen(true);
  }

  function handleMenuKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const items = Array.from(
      menuContainerRef.current?.querySelectorAll<HTMLElement>(
        '[role="menuitem"]',
      ) ?? [],
    );
    if (items.length === 0) return;
    const index = items.indexOf(document.activeElement as HTMLElement);
    const nextIndex =
      index < 0
        ? event.key === "ArrowDown"
          ? 0
          : items.length - 1
        : (index + (event.key === "ArrowDown" ? 1 : -1) + items.length) %
          items.length;
    items[nextIndex]?.focus();
  }

  const hasOverflow = disabled || !isActive;
  const canUse = !disabled && !isActive;

  return (
    <li
      aria-busy={pending || undefined}
      className={cn(
        "rounded-lg border border-border bg-surface p-4",
        adaptive && "md:rounded-none md:border-0 md:bg-transparent",
      )}
    >
      {editing ? (
        <form
          className="flex flex-col gap-3 md:max-w-xl"
          noValidate
          onSubmit={save}
        >
          <div className="flex items-start gap-3">
            <Store
              aria-hidden="true"
              className="mt-0.5 size-7 shrink-0 text-primary"
              strokeWidth={1.75}
            />
            <div className="min-w-0 flex-1">
              <TextField
                label={nameLabel}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                autoComplete="organization"
                autoFocus
                required
                disabled={pending}
                error={error ?? undefined}
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-2 pl-10">
            <Button type="submit" size="md" disabled={pending}>
              Guardar
            </Button>
            <Button
              type="button"
              variant="outline"
              size="md"
              disabled={pending}
              onClick={cancelEditing}
            >
              Cancelar
            </Button>
          </div>
        </form>
      ) : (
        <>
          <div
            className={cn(
              "flex flex-wrap items-start gap-x-3",
              adaptive &&
                "md:flex-nowrap md:items-center md:gap-x-4 xl:grid xl:grid-cols-[28px_minmax(0,1fr)_16rem_28rem] xl:gap-x-3",
            )}
          >
            <div
              className={cn(
                "order-1 flex min-w-0 flex-1 items-start gap-3",
                adaptive && "md:items-center xl:contents",
              )}
            >
              <Store
                aria-hidden="true"
                className={cn(
                  "mt-0.5 size-7 shrink-0 text-primary",
                  adaptive && "md:mt-0",
                )}
                strokeWidth={1.75}
              />
              <div
                className={cn(
                  "min-w-0 flex-1",
                  adaptive &&
                    "md:block lg:flex lg:items-center lg:gap-4 xl:contents",
                )}
              >
                <p
                  className={cn(
                    "break-words text-lg font-bold leading-7 text-foreground",
                    adaptive && "md:min-w-0 lg:flex-1",
                  )}
                >
                  {saved}
                </p>
                <div
                  className={cn(
                    "mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-2",
                    adaptive && "md:mt-1.5 lg:mt-0 lg:shrink-0",
                  )}
                >
                  {disabled ? (
                    <StatusBadge
                      tone="closed"
                      label={disabledLabel}
                      className="bg-status-neutral-soft font-bold text-status-neutral"
                    />
                  ) : (
                    <StatusBadge
                      tone="success"
                      label={enabledLabel}
                      className="bg-status-enabled-soft font-bold text-status-enabled"
                    />
                  )}
                  {isActive && !disabled ? (
                    <StatusBadge
                      tone="info"
                      label={inUseLabel}
                      icon={CashRegisterIcon}
                      className="bg-primary-soft font-bold text-teal-700"
                    />
                  ) : null}
                </div>
              </div>
            </div>
            {hasOverflow ? (
              <div
                ref={menuContainerRef}
                className={cn(
                  "relative order-2 -mr-2 -mt-2 shrink-0",
                  adaptive && "md:order-3 md:mr-0 md:mt-0 xl:hidden",
                )}
              >
                <button
                  ref={menuButtonRef}
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  aria-controls={menuOpen ? menuId : undefined}
                  aria-label={`Más acciones de ${saved}`}
                  disabled={pending}
                  onClick={() => setMenuOpen((open) => !open)}
                  className="flex size-11 items-center justify-center rounded-md text-ink-500 hover:bg-surface-subtle disabled:pointer-events-none disabled:opacity-60"
                >
                  <Ellipsis aria-hidden="true" className="size-6" />
                </button>
                {menuOpen ? (
                  <div
                    id={menuId}
                    role="menu"
                    aria-label={`Acciones de ${saved}`}
                    onKeyDown={handleMenuKeyDown}
                    className="absolute right-0 top-full z-20 mt-2 flex min-w-48 flex-col rounded-md border border-border bg-surface p-1 shadow-card"
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-1.5 right-4 size-3 rotate-45 border-l border-t border-border bg-surface"
                    />
                    <button
                      type="button"
                      role="menuitem"
                      disabled={pending}
                      onClick={() => startEditing("menu")}
                      className={cn(menuItemClass, "text-foreground")}
                    >
                      <Pencil
                        aria-hidden="true"
                        className="size-5 shrink-0"
                        strokeWidth={1.75}
                      />
                      Editar
                    </button>
                    {!disabled && !isActive ? (
                      <button
                        type="button"
                        role="menuitem"
                        disabled={pending}
                        onClick={() => openConfirm(menuButtonRef.current)}
                        className={cn(
                          menuItemClass,
                          "text-danger-ink hover:bg-status-error-soft",
                        )}
                      >
                        <Ban
                          aria-hidden="true"
                          className="size-5 shrink-0"
                          strokeWidth={1.75}
                        />
                        Deshabilitar
                      </button>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : null}

            <div
              className={cn(
                "order-3 mt-3 w-full border-t border-border pt-2",
                adaptive && "md:order-2 md:mt-0 md:w-auto md:border-0 md:p-0",
              )}
            >
              {disabled ? (
                <div
                  className={cn(
                    "flex flex-wrap items-center gap-2 pl-8",
                    adaptive && "md:pl-0",
                  )}
                >
                  <button
                    type="button"
                    className={cn(actionClass, "px-2", adaptive && "md:px-3")}
                    disabled={pending}
                    onClick={() => changeEnabled(true)}
                  >
                    <RefreshCw
                      aria-hidden="true"
                      className="size-5 shrink-0"
                      strokeWidth={1.75}
                    />
                    {reactivateLabel}
                  </button>
                  {adaptive ? (
                    <button
                      ref={editButtonRef}
                      type="button"
                      className={cn(
                        actionClass,
                        "hidden xl:inline-flex xl:px-3",
                      )}
                      disabled={pending}
                      onClick={() => startEditing("edit")}
                    >
                      <Pencil
                        aria-hidden="true"
                        className="size-5 shrink-0"
                        strokeWidth={1.75}
                      />
                      Editar
                    </button>
                  ) : null}
                </div>
              ) : isActive ? (
                <div className="flex items-stretch xl:items-center">
                  <button
                    ref={editButtonRef}
                    type="button"
                    className={cn(
                      actionClass,
                      "flex-1 justify-center px-1",
                      adaptive && "md:flex-initial md:px-3",
                    )}
                    disabled={pending}
                    onClick={() => startEditing("edit")}
                  >
                    <Pencil
                      aria-hidden="true"
                      className="size-5 shrink-0"
                      strokeWidth={1.75}
                    />
                    Editar
                  </button>
                  <span
                    aria-hidden="true"
                    className="h-7 w-px shrink-0 self-center bg-border"
                  />
                  <button
                    ref={disableButtonRef}
                    type="button"
                    className={cn(
                      actionClass,
                      "flex-1 justify-center px-1 text-danger-ink hover:bg-status-error-soft",
                      adaptive && "md:flex-initial md:px-3",
                    )}
                    disabled={pending}
                    onClick={() => openConfirm(disableButtonRef.current)}
                  >
                    <Ban
                      aria-hidden="true"
                      className="size-5 shrink-0"
                      strokeWidth={1.75}
                    />
                    Deshabilitar
                  </button>
                </div>
              ) : canUse ? (
                <div className="flex flex-wrap items-center gap-2">
                  <form
                    action={switchAction}
                    className={cn("pl-8", adaptive && "md:pl-0")}
                  >
                    <input type="hidden" name={idField} value={id} />
                    <input type="hidden" name="desde" value={desde} />
                    <SwitchSubmit label={useLabel} adaptive={adaptive} />
                  </form>
                  {adaptive ? (
                    <>
                      <button
                        ref={editButtonRef}
                        type="button"
                        className={cn(
                          actionClass,
                          "hidden xl:inline-flex xl:px-3",
                        )}
                        disabled={pending}
                        onClick={() => startEditing("edit")}
                      >
                        <Pencil
                          aria-hidden="true"
                          className="size-5 shrink-0"
                          strokeWidth={1.75}
                        />
                        Editar
                      </button>
                      <button
                        type="button"
                        className={cn(
                          actionClass,
                          "hidden xl:inline-flex xl:px-3 text-danger-ink hover:bg-status-error-soft",
                        )}
                        disabled={pending}
                        onClick={(event) => openConfirm(event.currentTarget)}
                      >
                        <Ban
                          aria-hidden="true"
                          className="size-5 shrink-0"
                          strokeWidth={1.75}
                        />
                        Deshabilitar
                      </button>
                    </>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>

          {error ? (
            <p
              role="alert"
              className="mt-2 text-sm font-semibold text-status-error"
            >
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
