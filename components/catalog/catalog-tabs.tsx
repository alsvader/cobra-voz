import Link from "next/link";
import { Package, Tags, UtensilsCrossed, type LucideIcon } from "lucide-react";
import { ROUTES } from "@/lib/routes";
import { cn } from "@/lib/utils";

export type CatalogSection = "productos" | "categorias" | "inventario" | "menu";

const SECTIONS: {
  id: CatalogSection;
  label: string;
  href: string;
  icon: LucideIcon;
}[] = [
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
];

/**
 * Subnavegación de Gestión desde tablet: el rail compacto no ofrece estas
 * secciones. Son enlaces a otras rutas, no pestañas ARIA.
 */
export function CatalogTabs({
  current,
  className,
}: {
  current: CatalogSection;
  className?: string;
}) {
  return (
    <nav
      aria-label="Secciones de productos"
      className={cn(
        "overflow-x-auto border-b border-border [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        className,
      )}
    >
      <ul className="flex gap-1">
        {SECTIONS.map(({ id, label, href, icon: Icon }) => {
          const active = id === current;
          return (
            <li key={id} className="shrink-0">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "-mb-px flex min-h-12 items-center gap-2 border-b-[3px] px-4 text-base whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus",
                  active
                    ? "border-primary font-bold text-primary"
                    : "border-transparent font-semibold text-foreground hover:text-primary",
                )}
              >
                <Icon aria-hidden="true" className="size-5 shrink-0" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
