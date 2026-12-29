"use client";

import { useEffect } from "react";
import { Notice } from "@/components/ui/notice";

export function BusinessSavedNotice() {
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("guardado") !== "negocio") return;
    url.searchParams.delete("guardado");
    window.history.replaceState(window.history.state, "", url);
  }, []);

  return (
    <Notice tone="success" label="Configuración guardada">
      Los cambios del negocio se guardaron correctamente.
    </Notice>
  );
}
