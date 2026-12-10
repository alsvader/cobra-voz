"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { qrMatrix, qrSvgPath } from "@/lib/qr";

/** QR del enlace público. Abre el mismo menú que el enlace. */
export function MenuLinkQr({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  const drawing = useMemo(() => {
    try {
      return qrSvgPath(qrMatrix(url));
    } catch {
      return null;
    }
  }, [url]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="flex flex-col items-center gap-3">
      {drawing ? (
        <div className="rounded-lg border border-border bg-white">
          <svg
            role="img"
            aria-label="Código QR del menú público"
            viewBox={`0 0 ${drawing.size} ${drawing.size}`}
            shapeRendering="crispEdges"
            className="block aspect-square w-52"
          >
            <rect width="100%" height="100%" fill="#ffffff" />
            <path d={drawing.path} fill="#000000" />
          </svg>
        </div>
      ) : null}
      <p className="break-all text-center text-sm text-muted-foreground">
        {url}
      </p>
      <Button
        type="button"
        variant="outline"
        size="md"
        onClick={() => void copy()}
      >
        {copied ? "Enlace copiado" : "Copiar enlace"}
      </Button>
    </div>
  );
}
