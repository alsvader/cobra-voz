"use client";

import { useMemo, useState } from "react";
import { Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { qrMatrix, qrSvgPath } from "@/lib/qr";

/** QR del enlace público. Abre el mismo menú que el enlace. */
export function MenuLinkQr({ url }: { url: string }) {
  const [copyState, setCopyState] = useState<"idle" | "copied" | "error">(
    "idle",
  );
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
      setCopyState("copied");
    } catch {
      setCopyState("error");
    }
  }

  return (
    <div className="flex flex-col items-center gap-3 xl:flex-row xl:items-center xl:gap-5">
      {drawing ? (
        <div className="rounded-lg border border-border bg-white">
          <svg
            role="img"
            aria-label="Código QR del menú público"
            viewBox={`0 0 ${drawing.size} ${drawing.size}`}
            shapeRendering="crispEdges"
            className="block aspect-square w-52 xl:w-56"
          >
            <rect width="100%" height="100%" fill="#ffffff" />
            <path d={drawing.path} fill="#000000" />
          </svg>
        </div>
      ) : null}
      <div className="flex w-full min-w-0 flex-col items-center gap-3">
        <p className="w-full break-all rounded-md border border-border bg-canvas p-3 text-center text-sm text-foreground">
          {url}
        </p>
        <Button
          type="button"
          variant="outline"
          size="md"
          className="w-full border-primary text-base font-bold whitespace-nowrap text-primary xl:w-auto xl:self-start xl:px-3"
          onClick={() => void copy()}
        >
          <Copy aria-hidden="true" />
          {copyState === "copied" ? "Enlace copiado" : "Copiar enlace"}
        </Button>
        {copyState === "error" ? (
          <p role="status" className="text-sm text-status-error">
            No se pudo copiar el enlace. Puedes seleccionarlo y copiarlo
            manualmente.
          </p>
        ) : null}
      </div>
    </div>
  );
}
