import type { ComponentProps } from "react";
import { LoaderCircle, Mic } from "lucide-react";
import { cn } from "@/lib/utils";

export type VoiceCaptureState =
  | "idle"
  | "listening"
  | "processing"
  /** Servicio de voz no disponible: la captura manual sigue disponible. */
  | "unavailable";

const ORB_LABELS: Record<VoiceCaptureState, string> = {
  idle: "Hablar para cobrar",
  listening: "Escuchando…",
  processing: "Reconociendo importe…",
  unavailable: "Hablar para cobrar",
};

const BAR_LABELS: Record<VoiceCaptureState, string> = {
  idle: "Cobrar por voz",
  listening: "Escuchando…",
  processing: "Procesando voz…",
  unavailable: "Cobrar por voz",
};

export type VoiceCaptureButtonProps = Omit<
  ComponentProps<"button">,
  "children" | "disabled"
> & {
  state: VoiceCaptureState;
  /** `orb` es el control circular histórico. `bar` es el CTA de Inicio. */
  appearance?: "orb" | "bar";
};

/**
 * Control circular de micrófono (DESIGN.md §6.2): 112 px (96 px en pantallas
 * muy angostas), ícono de 40 px y etiqueta debajo. Es solo presentación: la
 * grabación vive en `VoiceCapture`. Mientras escucha o procesa no admite otra pulsación.
 * La animación es decorativa y nunca implica que la grabación haya funcionado.
 */
export function VoiceCaptureButton({
  state,
  appearance = "orb",
  className,
  ...props
}: VoiceCaptureButtonProps) {
  const label = (appearance === "bar" ? BAR_LABELS : ORB_LABELS)[state];
  const busy = state === "processing";

  if (appearance === "bar") {
    return (
      <button
        type="button"
        aria-label={label}
        aria-busy={busy || undefined}
        aria-pressed={state === "listening" ? true : undefined}
        disabled={state === "unavailable" || busy}
        className={cn(
          "flex h-14 w-full items-center justify-center gap-2 rounded-button bg-primary px-4 text-lg font-bold text-primary-foreground md:text-xl lg:h-16 lg:gap-3 lg:[&_svg]:size-8 xl:h-20 xl:text-2xl xl:[&_svg]:size-10",
          "transition-colors duration-150 ease-out hover:bg-primary-hover active:bg-primary-pressed",
          "disabled:bg-muted disabled:text-ink-400",
          state === "listening" &&
            "ring-2 ring-primary ring-offset-2 ring-offset-canvas",
          className,
        )}
        {...props}
      >
        {busy ? (
          <LoaderCircle
            aria-hidden="true"
            className="size-6 motion-safe:animate-spin"
          />
        ) : (
          <Mic aria-hidden="true" className="size-6" />
        )}
        <span data-testid="voice-capture-label">{label}</span>
      </button>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <button
        type="button"
        aria-label={label}
        aria-busy={busy || undefined}
        aria-pressed={state === "listening" ? true : undefined}
        disabled={state === "unavailable" || busy}
        className={cn(
          "flex size-28 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-card max-[340px]:size-24",
          "transition-colors duration-150 ease-out hover:bg-teal-700 active:bg-teal-700",
          "disabled:bg-muted disabled:text-ink-400 disabled:shadow-none",
          state === "listening" &&
            "ring-4 ring-teal-700 ring-offset-4 ring-offset-canvas",
          className,
        )}
        {...props}
      >
        {busy ? (
          <LoaderCircle
            aria-hidden="true"
            className="size-10 motion-safe:animate-spin"
          />
        ) : (
          <Mic aria-hidden="true" className="size-10" />
        )}
      </button>
      <p
        className="text-lg font-semibold text-foreground"
        aria-live="polite"
        data-testid="voice-capture-label"
      >
        {label}
      </p>
    </div>
  );
}
