import Link from "next/link";
import { ClipboardList, Package, Store } from "lucide-react";
import { CashRegisterIcon } from "@/components/shell/cash-register-icon";
import { ROUTES } from "@/lib/routes";

const shortcuts = [
  { href: ROUTES.caja, label: "Caja", icon: CashRegisterIcon },
  { href: ROUTES.counter, label: "Mostrador", icon: Store },
  { href: ROUTES.kitchen, label: "Comandas", icon: ClipboardList },
  { href: ROUTES.products, label: "Productos", icon: Package },
] as const;

export function OperationShortcuts() {
  return (
    <section aria-label="Operación" className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold text-foreground">Operación</h2>
      <ul className="grid grid-cols-2 gap-2 md:gap-3">
        {shortcuts.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              className="flex min-h-14 items-center gap-3 rounded-md border border-border bg-surface px-3 py-3 text-base font-semibold text-foreground md:min-h-20"
            >
              <item.icon
                aria-hidden="true"
                className="size-6 shrink-0 text-primary"
              />
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
