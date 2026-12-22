import type { ReactNode } from "react";
import { AppBar, AppRail, AppSidebar } from "@/components/shell/app-nav";
import { AppShell } from "@/components/ui/app-shell";
import { PageHeader } from "@/components/ui/page-header";

/** Shell de catálogo. En compacto, Más queda activo porque Productos vive ahí. */
export function CatalogShell({
  title,
  backHref,
  backLabel = "Volver a productos",
  mobileHeader,
  current = "productos",
  children,
}: {
  title?: string;
  backHref?: string;
  backLabel?: string;
  mobileHeader?: ReactNode;
  current?: "productos" | "menu";
  children: ReactNode;
}) {
  return (
    <AppShell
      frame="workspace"
      sideNav={
        <>
          <AppSidebar current={current} />
          <AppRail current={current} />
        </>
      }
      bottomNav={<AppBar current={current} collapse />}
      workspaceHeader={
        mobileHeader ? (
          <div className="md:hidden">{mobileHeader}</div>
        ) : undefined
      }
    >
      {title && backHref ? (
        <div className={mobileHeader ? "hidden md:block" : undefined}>
          <PageHeader title={title} backHref={backHref} backLabel={backLabel} />
        </div>
      ) : null}
      {children}
    </AppShell>
  );
}
