"use client";

import { CircleAlert } from "lucide-react";

export default function OrderLoadError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#f8f5ef] px-4 py-10 text-[#173b38]">
      <section
        className="w-full max-w-lg rounded-2xl border border-[#ded8ce] bg-white/70 p-6 sm:p-8"
        role="alert"
      >
        <CircleAlert
          aria-hidden="true"
          className="mb-4 size-8 text-status-error"
        />
        <h1 className="text-2xl font-bold">No pudimos cargar el seguimiento</h1>
        <p className="mt-3 leading-6 text-ink-500">
          El estado del pago no se pudo consultar. Intenta cargar esta página de
          nuevo.
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-5 min-h-12 cursor-pointer rounded-lg bg-[#103b36] px-5 font-bold text-white hover:bg-[#1c514b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          Volver a cargar
        </button>
      </section>
    </main>
  );
}
