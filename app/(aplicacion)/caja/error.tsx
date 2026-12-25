"use client";

import { AppBar, AppRail, AppSidebar } from "@/components/shell/app-nav";
import { AppShell } from "@/components/ui/app-shell";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";

export default function CajaError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <AppShell
      frame="workspace"
      sideNav={
        <>
          <AppSidebar current="caja" />
          <AppRail current="caja" />
        </>
      }
      bottomNav={<AppBar current="caja" collapse />}
    >
      <h1 className="mb-4 text-2xl font-bold">Caja</h1>
      <Notice
        tone="error"
        label="No pudimos cargar la caja"
        action={
          <Button variant="outline" size="md" onClick={reset}>
            Reintentar
          </Button>
        }
      >
        Revisa tu conexión e inténtalo de nuevo.
      </Notice>
    </AppShell>
  );
}
