"use client";

import { useRef, type ComponentType, type ReactNode } from "react";
import Link from "next/link";
import {
  ChartColumn,
  ClipboardList,
  Ellipsis,
  House,
  Keyboard,
  MapPin,
  Mic,
  Package,
  Settings,
  Store,
  Tags,
  UtensilsCrossed,
} from "lucide-react";
import { CashRegisterIcon } from "@/components/shell/cash-register-icon";
import { Logo } from "@/components/brand/logo";
import { cn } from "@/lib/utils";
import { ROUTES } from "@/lib/routes";

export type NavCurrent =
  | "inicio"
  | "cobro"
  | "ventas"
  | "comandas"
  | "caja"
  | "productos"
  | "categorias"
  | "inventario"
  | "menu"
  | "mostrador"
  | "negocios"
  | "sucursales"
  | "configuracion";

type Icon = ComponentType<{ className?: string }>;

type Destination = {
  id: string;
  label: string;
  href: string;
  icon: Icon;
};

const voiceHref = `${ROUTES.app}#cobro-voz`;

const chargeChoices: Destination[] = [
  { id: "voz", label: "Cobro por voz", href: voiceHref, icon: Mic },
  {
    id: "manual",
    label: "Cobro manual",
    href: ROUTES.confirmAmount,
    icon: Keyboard,
  },
  { id: "mostrador", label: "Mostrador", href: ROUTES.counter, icon: Store },
];

const moreChoices: Destination[] = [
  {
    id: "comandas",
    label: "Comandas",
    href: ROUTES.kitchen,
    icon: ClipboardList,
  },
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
  { id: "negocios", label: "Negocios", href: ROUTES.businesses, icon: Store },
  {
    id: "sucursales",
    label: "Sucursales",
    href: ROUTES.branches,
    icon: MapPin,
  },
  {
    id: "configuracion",
    label: "Configuración",
    href: ROUTES.settings,
    icon: Settings,
  },
];

function isCurrent(current: NavCurrent, id: string): boolean {
  return current === id;
}

function isMoreCurrent(current: NavCurrent): boolean {
  return (
    current === "comandas" ||
    current === "productos" ||
    current === "categorias" ||
    current === "inventario" ||
    current === "menu" ||
    current === "negocios" ||
    current === "sucursales" ||
    current === "configuracion"
  );
}

function barClass(active: boolean) {
  return cn(
    "relative flex min-h-16 min-w-0 flex-1 flex-col items-center justify-center gap-1 px-0.5 text-sm font-medium",
    active
      ? "text-primary font-semibold after:absolute after:bottom-0 after:h-1 after:w-3/5 after:rounded-full after:bg-primary"
      : "text-ink-500",
  );
}

function railClass(active: boolean) {
  return cn(
    "flex min-h-16 w-full flex-col items-center justify-center gap-1 rounded-md px-1 py-2 text-sm font-semibold",
    active ? "bg-primary-soft text-primary" : "text-ink-500",
  );
}

function sideClass(active: boolean) {
  return cn(
    "flex min-h-11 items-center gap-2 rounded-md px-3 text-sm font-semibold",
    active
      ? "bg-primary-soft text-primary"
      : "text-foreground hover:bg-surface-subtle",
  );
}

function NavSheet({
  label,
  icon: Icon,
  items,
  active,
  compact,
}: {
  label: string;
  icon: Icon;
  items: Destination[];
  active: boolean;
  compact: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-current={active ? "page" : undefined}
        className={compact ? railClass(active) : barClass(active)}
        onClick={() => ref.current?.showModal()}
      >
        <Icon aria-hidden="true" className="size-5" />
        {label}
      </button>
      <dialog ref={ref} className="nav-sheet" aria-label={label}>
        <div className="flex flex-col gap-1 p-3">
          <p className="px-3 py-2 text-sm font-semibold text-ink-500">
            {label}
          </p>
          {items.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              className="flex min-h-11 items-center gap-2 rounded-md px-3 font-semibold text-foreground hover:bg-surface-subtle"
              onClick={() => ref.current?.close()}
            >
              <item.icon aria-hidden="true" className="size-5 text-primary" />
              {item.label}
            </Link>
          ))}
          <button
            type="button"
            className="mt-1 min-h-11 rounded-md px-3 text-left font-semibold text-ink-500 hover:bg-surface-subtle"
            onClick={() => ref.current?.close()}
          >
            Cerrar
          </button>
        </div>
      </dialog>
    </>
  );
}

function TabLink({
  href,
  label,
  icon: Icon,
  active,
  compact,
}: Destination & { active: boolean; compact: boolean }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={compact ? railClass(active) : barClass(active)}
    >
      <Icon aria-hidden="true" className={compact ? "size-5" : "size-6"} />
      {label}
    </Link>
  );
}

/** Cinco destinos de móvil. Cobrar elige voz, manual o mostrador y no emite. */
export function AppBar({
  current,
  collapse = false,
}: {
  current: NavCurrent;
  /** En el workspace, el rail y el sidebar ocupan el lugar desde 768 px. */
  collapse?: boolean;
}) {
  return (
    <nav
      aria-label="Principal"
      className={cn(
        "sticky bottom-0 z-10 mx-1 mb-1 flex rounded-xl border border-border bg-surface pb-[env(safe-area-inset-bottom)] shadow-card print:hidden",
        collapse && "md:hidden",
      )}
    >
      <TabLink
        id="inicio"
        href={ROUTES.app}
        label="Inicio"
        icon={House}
        active={isCurrent(current, "inicio")}
        compact={false}
      />
      <NavSheet
        label="Cobrar"
        icon={Mic}
        items={chargeChoices}
        active={current === "cobro" || current === "mostrador"}
        compact={false}
      />
      <TabLink
        id="caja"
        href={ROUTES.caja}
        label="Caja"
        icon={CashRegisterIcon}
        active={isCurrent(current, "caja")}
        compact={false}
      />
      <TabLink
        id="ventas"
        href={ROUTES.sales}
        label="Ventas"
        icon={ChartColumn}
        active={isCurrent(current, "ventas")}
        compact={false}
      />
      <NavSheet
        label="Más"
        icon={Ellipsis}
        items={moreChoices}
        active={isMoreCurrent(current)}
        compact={false}
      />
    </nav>
  );
}

/** Rail de tablet. Mismos cinco destinos, en columna. */
export function AppRail({
  current,
  className,
}: {
  current: NavCurrent;
  className?: string;
}) {
  return (
    <nav
      aria-label="Principal"
      className={cn(
        "hidden w-[5.25rem] shrink-0 flex-col gap-1 rounded-lg border border-border bg-surface px-1 py-3 print:hidden md:ml-3 md:my-2 md:flex xl:hidden",
        className,
      )}
    >
      <TabLink
        id="inicio"
        href={ROUTES.app}
        label="Inicio"
        icon={House}
        active={isCurrent(current, "inicio")}
        compact
      />
      <NavSheet
        label="Cobrar"
        icon={Mic}
        items={chargeChoices}
        active={current === "cobro" || current === "mostrador"}
        compact
      />
      <TabLink
        id="caja"
        href={ROUTES.caja}
        label="Caja"
        icon={CashRegisterIcon}
        active={isCurrent(current, "caja")}
        compact
      />
      <TabLink
        id="ventas"
        href={ROUTES.sales}
        label="Ventas"
        icon={ChartColumn}
        active={isCurrent(current, "ventas")}
        compact
      />
      <NavSheet
        label="Más"
        icon={Ellipsis}
        items={moreChoices}
        active={isMoreCurrent(current)}
        compact
      />
    </nav>
  );
}

function SideLink({ item, active }: { item: Destination; active: boolean }) {
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={sideClass(active)}
    >
      <item.icon aria-hidden="true" className="size-5" />
      {item.label}
    </Link>
  );
}

function SideGroup({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <p className="px-3 pb-1 pt-3 text-xs font-semibold text-ink-500">
        {title}
      </p>
      {children}
    </div>
  );
}

/** Sidebar de escritorio, agrupado. Inventario abre el catálogo: no hay otra ruta. */
export function AppSidebar({
  current,
  className,
}: {
  current: NavCurrent;
  className?: string;
}) {
  return (
    <nav
      aria-label="Principal"
      className={cn(
        "hidden w-60 shrink-0 flex-col border-r border-border bg-surface px-3 py-4 print:hidden xl:flex",
        className,
      )}
    >
      <Link href={ROUTES.app} className="mb-3 rounded-md px-3 py-2">
        <Logo />
      </Link>
      <SideLink
        item={{ id: "inicio", label: "Inicio", href: ROUTES.app, icon: House }}
        active={current === "inicio"}
      />
      <SideGroup title="Cobros">
        {chargeChoices.map((item) => (
          <SideLink
            key={item.id}
            item={item}
            active={
              (current === "mostrador" && item.id === "mostrador") ||
              (current === "cobro" && item.id === "manual")
            }
          />
        ))}
      </SideGroup>
      <SideGroup title="Operación">
        <SideLink
          item={{
            id: "caja",
            label: "Caja",
            href: ROUTES.caja,
            icon: CashRegisterIcon,
          }}
          active={current === "caja"}
        />
        <SideLink
          item={{
            id: "comandas",
            label: "Comandas",
            href: ROUTES.kitchen,
            icon: ClipboardList,
          }}
          active={current === "comandas"}
        />
      </SideGroup>
      <SideGroup title="Gestión">
        <SideLink
          item={{
            id: "productos",
            label: "Productos",
            href: ROUTES.products,
            icon: Package,
          }}
          active={current === "productos"}
        />
        <SideLink
          item={{
            id: "categorias",
            label: "Categorías",
            href: ROUTES.categories,
            icon: Tags,
          }}
          active={current === "categorias"}
        />
        <SideLink
          item={{
            id: "inventario",
            label: "Inventario",
            href: ROUTES.inventory,
            icon: Package,
          }}
          active={current === "inventario"}
        />
        <SideLink
          item={{
            id: "menu",
            label: "Menú público",
            href: ROUTES.menuDesk,
            icon: UtensilsCrossed,
          }}
          active={current === "menu"}
        />
      </SideGroup>
      <SideGroup title="Finanzas">
        <SideLink
          item={{
            id: "ventas",
            label: "Ventas",
            href: ROUTES.sales,
            icon: ChartColumn,
          }}
          active={current === "ventas"}
        />
      </SideGroup>
      <SideGroup title="Administración">
        <SideLink
          item={{
            id: "negocios",
            label: "Negocios",
            href: ROUTES.businesses,
            icon: Store,
          }}
          active={current === "negocios"}
        />
        <SideLink
          item={{
            id: "sucursales",
            label: "Sucursales",
            href: ROUTES.branches,
            icon: MapPin,
          }}
          active={current === "sucursales"}
        />
        <SideLink
          item={{
            id: "configuracion",
            label: "Configuración",
            href: ROUTES.settings,
            icon: Settings,
          }}
          active={current === "configuracion"}
        />
      </SideGroup>
    </nav>
  );
}
