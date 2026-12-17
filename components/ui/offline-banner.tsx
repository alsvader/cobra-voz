"use client";

import { useLayoutEffect, useRef } from "react";
import { useOffline } from "next/offline";
import { WifiOff } from "lucide-react";

/**
 * Aviso global de conectividad. Solo informa: sin conexión no se puede crear
 * un cobro nuevo (RN-19) y nunca se afirma el resultado de un pago.
 *
 * Publica su alto en `--offline-banner-h` para que los marcos fijos de
 * pantalla completa (workspace, tarea de cobro) arranquen debajo de él.
 */
export function OfflineBanner() {
  const isOffline = useOffline();
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!isOffline || !element) return;
    const root = document.documentElement;
    const publish = () =>
      root.style.setProperty("--offline-banner-h", `${element.offsetHeight}px`);
    publish();
    const observer = new ResizeObserver(publish);
    observer.observe(element);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--offline-banner-h");
    };
  }, [isOffline]);

  if (!isOffline) {
    return null;
  }

  return (
    <div
      ref={ref}
      role="status"
      aria-live="polite"
      className="sticky top-0 z-50 flex items-center justify-center gap-2 bg-status-warning-soft px-4 py-2 text-center text-sm font-semibold text-status-warning"
    >
      <WifiOff aria-hidden="true" className="size-4 shrink-0" />
      Sin conexión. No podemos generar un cobro nuevo.
    </div>
  );
}
