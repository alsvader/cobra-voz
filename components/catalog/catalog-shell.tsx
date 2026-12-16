import type { ReactNode } from "react";
import { AppBar, AppRail, AppSidebar } from "@/components/shell/app-nav";
import { AppShell } from "@/components/ui/app-shell";
import { PageHeader } from "@/components/ui/page-header";

/** Shell de catálogo. En compacto, Más queda activo porque Productos vive ahí. */
export function CatalogShell({
  title,
  backHref,
  backLabel = "Volver a productos",
  children,
}: {
  title?: string;
  backHref?: string;
  backLabel?: string;
  children: ReactNode;
}) {
  return (
    <AppShell
      frame="workspace"
      sideNav={
        <>
          <AppSidebar current="productos" />
          <AppRail current="productos" />
        </>
      }
      bottomNav={<AppBar current="productos" collapse />}
    >
      {title && backHref ? (
        <PageHeader title={title} backHref={backHref} backLabel={backLabel} />
      ) : null}
      {children}
    </AppShell>
  );
}
