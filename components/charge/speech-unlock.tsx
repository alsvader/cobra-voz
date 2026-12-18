"use client";

import { useEffect } from "react";
import { primePaymentSpeech } from "@/adapters/speech/announce";

/**
 * Cualquier toque de la visita abre el audio del iPhone. Cubre retomar un
 * cobro y recargar el QR: si el pago ya llegó, ese toque lo dice.
 */
export function SpeechUnlock() {
  useEffect(() => {
    const unlock = () => primePaymentSpeech();
    document.addEventListener("touchend", unlock);
    document.addEventListener("click", unlock);
    return () => {
      document.removeEventListener("touchend", unlock);
      document.removeEventListener("click", unlock);
    };
  }, []);

  return null;
}
