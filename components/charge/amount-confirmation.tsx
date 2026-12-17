"use client";

import { useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { Landmark, Mic } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ChargeAlert } from "@/components/charge/charge-alert";
import { AmountDisplay } from "@/components/charge/amount-display";
import { TextField } from "@/components/ui/text-field";
import { primePaymentSpeech } from "@/adapters/speech/announce";
import {
  AMOUNT_ERROR_MESSAGES,
  centsToInputValue,
  formatMxn,
  parseAmountToCents,
} from "@/modules/charges/amount";
import { requestedProviderCents } from "@/components/charge/provider-amount";
import { MAX_CONCEPT_LENGTH } from "@/modules/charges/concept";
import { normalizeMxPhone } from "@/modules/charges/phone";
import { normalizeNumRef } from "@/modules/charges/reference";

export type CollectionMethod = "qr" | "pn" | "link";

export type ConfirmCharge = {
  cents: number;
  method: CollectionMethod;
  phoneNumber: string | null;
  concept: string | null;
  numRef: number | null;
};

export type ConfirmResult =
  /** El importe se aceptó: la pantalla queda bloqueada (el siguiente paso toma el control). */
  | { status: "accepted" }
  /** No se pudo continuar: se explica y se permite reintentar. */
  | { status: "error"; message: string };

export type AmountConfirmationProps = {
  /** Importe ya conocido (centavos) o `null` para captura manual desde cero. */
  initialCents: number | null;
  /** Frase reconocida por voz; omitir si el origen es manual (UX P02). */
  transcript?: string;
  /**
   * Acción explícita «Confirmar importe». Nunca se invoca sola ni con un
   * importe inválido, y a lo sumo una vez a la vez.
   */
  onConfirm: (charge: ConfirmCharge) => Promise<ConfirmResult> | ConfirmResult;
  /** Si se omite no se dibuja «Cancelar»: el «Volver» de la cabecera ya sale. */
  onCancel?: () => void;
  /** Solo si la voz está disponible (PR de voz); si no, no se muestra. */
  onRetryVoice?: () => void;
  /** En el piloto real el banco recibe un centavo, no el importe comercial. */
  pilotFixedCent?: boolean;
};

/**
 * P02 — Confirmación del importe (UX §4, UF-05).
 *
 * - El importe es lo más visible; el CTA principal es «Confirmar importe».
 * - «Corregir importe» abre el campo integrado; la cifra se actualiza al
 *   escribir y el CTA solo se habilita con un importe válido (> 0, ≤ 2
 *   decimales). Todo importe, editado o no, pasa por el mismo CTA explícito.
 * - Mientras hay una confirmación en curso (o ya aceptada) todo se bloquea
 *   para evitar duplicados; el backend se protegerá además con idempotencia.
 */
/** Safari mueve la página al cerrar el teclado; un fetch en ese momento se aborta. */
const IOS_KEYBOARD_SETTLE_MS = 400;

function isIosDevice(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent ?? "";
  if (/iPhone|iPad|iPod/i.test(ua)) return true;
  return navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
}

function settleIosKeyboard(): Promise<void> {
  if (!isIosDevice()) return Promise.resolve();
  const active = document.activeElement;
  if (active instanceof HTMLElement) active.blur();
  return new Promise((resolve) => {
    window.setTimeout(resolve, IOS_KEYBOARD_SETTLE_MS);
  });
}

export function AmountConfirmation({
  initialCents,
  transcript,
  onConfirm,
  onCancel,
  onRetryVoice,
  pilotFixedCent = false,
}: AmountConfirmationProps) {
  const [editing, setEditing] = useState(initialCents === null);
  const [draft, setDraft] = useState(
    initialCents === null ? "" : centsToInputValue(initialCents),
  );
  const [phase, setPhase] = useState<"idle" | "pending" | "accepted">("idle");
  const [method, setMethod] = useState<CollectionMethod>("qr");
  const [phoneDraft, setPhoneDraft] = useState("");
  const [conceptDraft, setConceptDraft] = useState("");
  const [referenceDraft, setReferenceDraft] = useState("");
  const [failure, setFailure] = useState<string | null>(null);
  // Candado síncrono: dos clics seguidos no pueden disparar dos confirmaciones.
  const inFlight = useRef(false);

  // cacheComponents oculta la ruta sin desmontarla. Al volver a verla, el
  // importe tiene que salir de la visita actual, no del cobro anterior.
  useLayoutEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    setEditing(initialCents === null);
    setDraft(initialCents === null ? "" : centsToInputValue(initialCents));
    setPhase("idle");
    setMethod("qr");
    setPhoneDraft("");
    setConceptDraft("");
    setReferenceDraft("");
    setFailure(null);
    inFlight.current = false;
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [initialCents, transcript]);

  const parsed = parseAmountToCents(draft);
  const cents = editing ? (parsed.ok ? parsed.cents : null) : initialCents;
  const phone = method === "pn" ? normalizeMxPhone(phoneDraft) : null;
  const locked = phase !== "idle";
  const canConfirm = cents !== null && (method !== "pn" || phone !== null);

  // Un campo vacío no es un error que mostrar: aparecería al perder el foco y
  // desplazaría los botones justo cuando se toca «Cancelar», perdiendo el toque.
  // La etiqueta y la ayuda ya indican qué escribir.
  const fieldError =
    editing && !parsed.ok && parsed.error !== "empty"
      ? AMOUNT_ERROR_MESSAGES[parsed.error]
      : undefined;
  const phoneError =
    method === "pn" && phoneDraft.trim() !== "" && !phone
      ? "Escribe los 10 dígitos del celular, sin lada."
      : undefined;

  async function confirm() {
    // Antes del await: en iPhone solo este turno puede abrir el audio.
    primePaymentSpeech();
    if (inFlight.current || !canConfirm || cents === null) return;
    inFlight.current = true;
    setFailure(null);
    setPhase("pending");

    try {
      // Al desactivar el campo, iPhone cierra el teclado y cancela el fetch
      // que ya va en curso («Load failed»). Hay que esperar a que termine.
      await settleIosKeyboard();
      const result = await onConfirm({
        cents,
        method,
        phoneNumber: phone,
        concept: method === "link" ? null : conceptDraft.trim() || null,
        numRef: method === "link" ? null : normalizeNumRef(referenceDraft),
      });
      if (result.status === "accepted") {
        setPhase("accepted");
        return;
      }
      setFailure(result.message);
    } catch {
      setFailure(
        "No pudimos continuar. Revisa tu conexión e inténtalo de nuevo.",
      );
    }
    inFlight.current = false;
    setPhase("idle");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void confirm();
  }

  function startEditing() {
    setEditing(true);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-5 pt-5"
      noValidate
    >
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold text-foreground md:text-[2rem] md:leading-10">
          {initialCents === null ? "Nuevo cobro" : "Confirmar importe"}
        </h1>
        {transcript && !editing ? (
          <p className="flex items-center gap-2 text-lg text-foreground">
            <Mic aria-hidden="true" className="size-7 shrink-0 text-primary" />
            <span>
              Escuchamos: <q>{transcript}</q>
            </span>
          </p>
        ) : null}
      </div>

      <AmountDisplay
        variant="financial"
        cents={cents}
        label="Importe comercial"
        editor={
          editing
            ? {
                value: draft,
                onValueChange: setDraft,
                error: fieldError,
                disabled: locked,
                // Foco al corregir o al llegar desde el cobro manual.
                autoFocus: true,
              }
            : undefined
        }
      />
      {cents !== null ? (
        <div className="flex items-center gap-4 rounded-lg border border-border bg-surface px-4 py-3">
          <Landmark
            aria-hidden="true"
            className="size-10 shrink-0 text-primary"
            strokeWidth={1.5}
          />
          <p className="flex min-w-0 flex-col">
            <span className="text-sm font-bold text-foreground min-[400px]:text-base">
              Importe solicitado al banco
              {pilotFixedCent ? " · Piloto" : ""}
            </span>
            <span className="flex flex-wrap items-baseline gap-x-1.5 font-bold tabular-nums text-foreground">
              <span className="text-2xl min-[360px]:text-3xl">
                {formatMxn(
                  requestedProviderCents(cents, { pilotFixedCent }) ?? cents,
                )}
              </span>
              <span aria-hidden="true" className="text-lg font-medium">
                MXN
              </span>
            </span>
          </p>
        </div>
      ) : null}

      {method !== "link" ? (
        <>
          <TextField
            label="Concepto"
            optional
            scale="lg"
            maxLength={MAX_CONCEPT_LENGTH}
            value={conceptDraft}
            disabled={locked}
            onChange={(event) => setConceptDraft(event.target.value)}
          />
          <TextField
            label="Referencia"
            optional
            scale="lg"
            inputMode="numeric"
            autoComplete="off"
            maxLength={7}
            placeholder="0000812"
            counter={`${referenceDraft.length}/7`}
            value={referenceDraft}
            disabled={locked}
            onChange={(event) =>
              setReferenceDraft(
                event.target.value.replace(/\D/g, "").slice(0, 7),
              )
            }
          />
        </>
      ) : null}

      <fieldset className="flex flex-col gap-3" disabled={locked}>
        <legend className="text-lg font-bold text-foreground">
          Forma de cobro
        </legend>
        <div className="flex flex-wrap gap-x-2 gap-y-1 min-[400px]:gap-x-5">
          {(
            [
              ["qr", "Código QR"],
              ["pn", "Notificación"],
              ["link", "Enlace"],
            ] as const
          ).map(([value, label]) => (
            <label
              key={value}
              className="flex min-h-11 items-center gap-1.5 text-base font-medium text-foreground min-[400px]:gap-2 min-[400px]:text-lg"
            >
              <input
                type="radio"
                name="forma-de-cobro"
                value={value}
                checked={method === value}
                disabled={locked}
                onChange={() => setMethod(value)}
                className="size-5 accent-primary min-[400px]:size-6"
              />
              {label}
            </label>
          ))}
        </div>
        {method === "qr" ? null : (
          <p className="text-sm text-muted-foreground">
            {method === "link"
              ? "Tu cliente abre el enlace y paga desde su celular."
              : "Enviamos el cobro al celular que recibe CoDi."}
          </p>
        )}
      </fieldset>

      {method === "pn" ? (
        <TextField
          label="Número de teléfono"
          scale="lg"
          hint="Número asociado a la aplicación bancaria del cliente. 10 dígitos, sin lada."
          type="tel"
          inputMode="numeric"
          autoComplete="tel"
          enterKeyHint="done"
          maxLength={20}
          value={phoneDraft}
          disabled={locked}
          error={phoneError}
          onChange={(event) => setPhoneDraft(event.target.value)}
        />
      ) : null}

      {failure ? (
        <ChargeAlert tone="error" title="No se confirmó">
          {failure}
        </ChargeAlert>
      ) : null}

      <div className="flex flex-col gap-3">
        <Button
          type="submit"
          className="text-lg font-bold"
          disabled={locked || !canConfirm}
        >
          {phase === "pending"
            ? method === "pn"
              ? "Enviando aviso…"
              : method === "link"
                ? "Creando enlace…"
                : "Generando código…"
            : phase === "accepted"
              ? "Importe confirmado"
              : "Confirmar cobro"}
        </Button>

        {!editing ? (
          <Button
            variant="outline"
            size="lg"
            className="text-lg font-bold"
            onClick={startEditing}
            disabled={locked}
          >
            Corregir importe
          </Button>
        ) : null}

        {onRetryVoice ? (
          <Button
            variant="ghost"
            size="md"
            className="w-full text-lg font-bold"
            onClick={onRetryVoice}
            disabled={locked}
          >
            Volver a hablar
          </Button>
        ) : null}

        {onCancel ? (
          <Button
            variant="ghost"
            size="md"
            className="w-full"
            onClick={onCancel}
            disabled={phase === "pending"}
          >
            Cancelar
          </Button>
        ) : null}
      </div>
    </form>
  );
}
