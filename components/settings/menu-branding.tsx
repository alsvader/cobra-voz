"use client";
import { useState } from "react";

export function MenuBranding({
  hasLogo,
  hasBanner,
}: {
  hasLogo: boolean;
  hasBanner: boolean;
}) {
  const [present, setPresent] = useState({ logo: hasLogo, banner: hasBanner });
  const [version, setVersion] = useState(0);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function change(tipo: "logo" | "banner", file?: File) {
    setBusy(true);
    setMessage("");
    try {
      const form = new FormData();
      if (file) form.set("photo", file);
      const response = await fetch(`/api/configuracion/marca/${tipo}`, {
        method: file ? "POST" : "DELETE",
        body: file ? form : undefined,
      });
      if (!response.ok)
        throw new Error(
          "No se pudo guardar. Usa JPG, PNG o WebP de hasta 4 MB.",
        );
      setPresent((current) => ({ ...current, [tipo]: !!file }));
      setVersion((v) => v + 1);
      setMessage(file ? "Imagen guardada." : "Imagen eliminada.");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "No se pudo guardar la imagen.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="flex flex-col gap-3" aria-labelledby="menu-branding">
      <h2 id="menu-branding" className="text-lg font-bold">
        Imágenes del menú público
      </h2>
      <div className="flex flex-col gap-5 rounded-lg border border-border bg-surface p-4">
        {(["logo", "banner"] as const).map((tipo) => (
          <div key={tipo} className="flex flex-col gap-2">
            <h3 className="font-bold">
              {tipo === "logo" ? "Logotipo" : "Portada"}
            </h3>
            {present[tipo] && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={`/api/configuracion/marca/${tipo}?v=${version}`}
                alt={tipo === "logo" ? "Logotipo actual" : "Portada actual"}
                className="max-h-32 max-w-full rounded-lg object-contain object-left"
              />
            )}
            <label className="text-sm font-semibold">
              {present[tipo] ? "Cambiar imagen" : "Elegir imagen"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={busy}
                className="mt-2 block w-full text-sm"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void change(tipo, file);
                  event.target.value = "";
                }}
              />
            </label>
            {present[tipo] && (
              <button
                type="button"
                disabled={busy}
                className="self-start text-sm font-semibold text-primary underline"
                onClick={() => void change(tipo)}
              >
                Quitar imagen
              </button>
            )}
          </div>
        ))}
        <p className="text-sm text-muted-foreground">
          JPG, PNG o WebP, hasta 4 MB. La portada se recorta para adaptarse a
          cada pantalla.
        </p>
        <p role="status" className="text-sm">
          {message}
        </p>
      </div>
    </section>
  );
}
