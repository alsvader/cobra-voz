import { CircleHelp } from "lucide-react";

export default function OrderNotFound() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#f8f5ef] px-4 py-10 text-[#173b38]">
      <section className="w-full max-w-lg rounded-2xl border border-[#ded8ce] bg-white/70 p-6 sm:p-8">
        <CircleHelp aria-hidden="true" className="mb-4 size-8 text-primary" />
        <h1 className="text-2xl font-bold">No encontramos este pedido</h1>
        <p className="mt-3 leading-6 text-ink-500">
          Revisa el enlace de seguimiento o vuelve a abrirlo desde Mis compras
          en el menú del negocio.
        </p>
      </section>
    </main>
  );
}
