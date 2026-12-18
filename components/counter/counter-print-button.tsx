"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Printer } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";

const PDF_NAME = "cobravoz-mostrador.pdf";

export function CounterPrintButton({ query }: { query: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const request = useRef<AbortController | null>(null);
  const title = useId();
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [error, setError] = useState("");
  const url = `/api/counter-qr/poster?${query}`;

  useEffect(() => () => request.current?.abort(), []);

  async function openPrint() {
    if (!CSS.supports("-webkit-touch-callout", "none")) {
      window.print();
      return;
    }

    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setFile(null);
    setError("");
    setLoading(true);
    dialog.current?.showModal();
    try {
      const response = await fetch(url, { signal: controller.signal });
      if (
        !response.ok ||
        response.headers.get("content-type") !== "application/pdf"
      ) {
        throw new Error("PDF no disponible");
      }
      const blob = await response.blob();
      if (!controller.signal.aborted) {
        const pdf = new File([blob], PDF_NAME, { type: "application/pdf" });
        if (navigator.canShare?.({ files: [pdf] })) setFile(pdf);
      }
    } catch {
      if (!controller.signal.aborted) {
        setError("No se pudo preparar el cartel. Intenta con Descargar PDF.");
      }
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }

  async function sharePdf() {
    if (!file) return;
    setError("");
    setSharing(true);
    try {
      // El PDF ya está cargado para conservar la activación del toque.
      await navigator.share({ files: [file] });
    } catch (cause) {
      if (!(cause instanceof DOMException && cause.name === "AbortError")) {
        setError("No se pudo abrir el menú de iOS. Intenta con Descargar PDF.");
      }
    } finally {
      setSharing(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="md"
        className="mt-3 w-full border-primary text-lg font-bold text-primary hover:bg-primary-soft print:hidden"
        onClick={() => void openPrint()}
      >
        <Printer aria-hidden="true" />
        Imprimir QR
      </Button>
      <dialog
        ref={dialog}
        aria-labelledby={title}
        onClose={() => {
          request.current?.abort();
          setFile(null);
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-xl border border-border bg-surface p-5 text-foreground shadow-card backdrop:bg-black/50 print:hidden"
      >
        <div className="flex flex-col gap-3">
          <h2 id={title} className="text-xl font-bold">
            Cartel de mostrador
          </h2>
          {loading ? <p role="status">Preparando el PDF…</p> : null}
          {error ? (
            <p role="alert" className="text-status-error">
              {error}
            </p>
          ) : null}
          {file ? (
            <>
              <p>Elige Imprimir o Guardar en Archivos en el menú de iOS.</p>
              <Button
                type="button"
                disabled={sharing}
                onClick={() => void sharePdf()}
              >
                Imprimir o guardar PDF
              </Button>
            </>
          ) : null}
          <a
            href={`${url}&download=1`}
            download={PDF_NAME}
            className={buttonVariants({ variant: "outline" })}
          >
            Descargar PDF
          </a>
          <Button
            type="button"
            variant="ghost"
            onClick={() => dialog.current?.close()}
          >
            Cerrar
          </Button>
        </div>
      </dialog>
    </>
  );
}
