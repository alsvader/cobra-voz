import Link from "next/link";
import { ClipboardList, Package, ShoppingCart, Store } from "lucide-react";
import { ROUTES } from "@/lib/routes";

const shortcuts = [
  { href: ROUTES.caja, label: "Caja", icon: ShoppingCart },
  { href: ROUTES.counter, label: "Mostrador", icon: Store },
  { href: ROUTES.kitchen, label: "Comandas", icon: ClipboardList },
  { href: ROUTES.products, label: "Productos", icon: Package },
] as const;

export function OperationShortcuts() {
  return (
    <section aria-label="Operación" className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold text-foreground">Operación</h2>
      <ul className="grid grid-cols-2 gap-3">
        {shortcuts.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              className="flex min-h-16 items-center gap-3 rounded-lg border border-border bg-surface px-3 py-3 font-semibold text-foreground"
            >
              <item.icon aria-hidden="true" className="size-5 text-primary" />
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
