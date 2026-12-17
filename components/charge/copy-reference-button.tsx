"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

/** Copia la referencia del cobro. Si el navegador no lo permite, no pasa nada. */
export function CopyReferenceButton({ reference }: { reference: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(reference);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  const Icon = copied ? Check : Copy;

  return (
    <button
      type="button"
      onClick={() => void copy()}
      aria-label={copied ? "Referencia copiada" : "Copiar referencia"}
      className="flex size-11 shrink-0 items-center justify-center rounded-md text-primary hover:bg-secondary"
    >
      <Icon aria-hidden="true" className="size-6" />
    </button>
  );
}
