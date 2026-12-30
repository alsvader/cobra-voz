import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type AppShellProps = Omit<ComponentProps<"div">, "children"> & {
  header?: ReactNode;
  /** Barra inferior: solo P01 y P04 (UX §2). P02/P03 no la reciben. */
  bottomNav?: ReactNode;
  /**
   * `focused` conserva la columna de 480 px (cobro, auth, ventas y lo aún
   * no rediseñado). `workspace` es el shell operativo de G01: ancho fluido.
   */
  frame?: "focused" | "workspace";
  /** Rail o sidebar. Solo se pinta en `workspace`; cada pieza se oculta sola. */
  sideNav?: ReactNode;
  /** Cabecera transversal de workspace (G01); no altera las tareas enfocadas. */
  workspaceHeader?: ReactNode;
  /** Permite desplazar la región principal con teclado cuando se requiere. */
  mainTabIndex?: 0;
  children: ReactNode;
};

/**
 * Contenedor móvil de DESIGN.md §6.1: ancho máximo 480 px centrado, padding
 * lateral de 16 px (≥360 px: 20 px) y zona segura inferior de iOS.
 */
export function AppShell({
  header,
  bottomNav,
  frame = "focused",
  sideNav,
  workspaceHeader,
  mainTabIndex,
  children,
  className,
  ...props
}: AppShellProps) {
  if (frame === "workspace") {
    return (
      <div
        className={cn(
          "fixed inset-x-0 bottom-0 top-[var(--offline-banner-h,0px)] flex w-full flex-col overflow-hidden bg-canvas print:static print:h-auto print:overflow-visible",
          className,
        )}
        {...props}
      >
        {workspaceHeader}
        <div className="flex min-h-0 flex-1">
          {sideNav}
          <div className="flex min-h-0 min-w-0 flex-1 flex-col">
            {header}
            <main
              tabIndex={mainTabIndex}
              className={cn(
                "flex min-h-0 flex-1 flex-col overflow-y-auto px-4 py-4 print:overflow-visible min-[360px]:px-5 md:px-6 md:py-6 xl:px-8",
                mainTabIndex === 0 &&
                  "focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary",
              )}
            >
              {children}
            </main>
            {bottomNav}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "mx-auto flex w-full max-w-shell flex-1 flex-col bg-canvas",
        className,
      )}
      {...props}
    >
      {header}
      <main
        className={cn(
          "flex flex-1 flex-col px-4 min-[360px]:px-5",
          bottomNav ? "pb-6" : "pb-[calc(1.5rem+env(safe-area-inset-bottom))]",
        )}
      >
        {children}
      </main>
      {bottomNav}
    </div>
  );
}
