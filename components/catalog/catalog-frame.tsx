import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight, Package, Tags, UtensilsCrossed } from "lucide-react";
import { AppBar, AppRail, AppSidebar } from "@/components/shell/app-nav";
import type { CatalogSection } from "@/components/catalog/catalog-tabs";
import { AppShell } from "@/components/ui/app-shell";
import { ROUTES } from "@/lib/routes";

const shortcuts = [
  { id: "productos", label: "Productos", href: ROUTES.products, icon: Package },
  {
    id: "categorias",
    label: "Categorías",
    href: ROUTES.categories,
    icon: Tags,
  },
  {
    id: "inventario",
    label: "Inventario",
    href: ROUTES.inventory,
    icon: Package,
  },
  {
    id: "menu",
    label: "Menú público",
    href: ROUTES.menuDesk,
    icon: UtensilsCrossed,
  },
] as const;

/** Accesos de Gestión en mobile; omite la sección en la que ya estás. */
export function CatalogShortcuts({
  current,
  className,
}: {
  current: CatalogSection;
  className?: string;
}) {
  return (
    <nav aria-label="Gestión de productos" className={className}>
      <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface">
        {shortcuts
          .filter(({ id }) => id !== current)
          .map(({ label, href, icon: Icon }) => (
            <li key={href}>
              <Link
                href={href}
                className="flex min-h-12 items-center gap-3 px-4 py-2 text-base font-bold text-foreground transition-colors duration-150 hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus"
              >
                <Icon aria-hidden="true" className="size-5 shrink-0" />
                <span className="flex-1">{label}</span>
                <ChevronRight aria-hidden="true" className="size-5 shrink-0" />
              </Link>
            </li>
          ))}
      </ul>
    </nav>
  );
}

export function CatalogFrame({
  current = "productos",
  workspaceHeader,
  children,
}: {
  current?: "productos" | "categorias" | "inventario" | "menu";
  workspaceHeader?: ReactNode;
  children: ReactNode;
}) {
  return (
    <AppShell
      frame="workspace"
      sideNav={
        <>
          <AppSidebar current={current} className="g01-desktop-sidebar" />
          <AppRail
            current={current}
            className="g01-tablet-rail lg:my-6 lg:w-24"
          />
        </>
      }
      bottomNav={<AppBar current={current} collapse />}
      workspaceHeader={workspaceHeader}
    >
      {children}
    </AppShell>
  );
}
