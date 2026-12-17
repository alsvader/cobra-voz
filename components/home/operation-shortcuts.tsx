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
      <h2 className="text-xl font-bold text-foreground lg:text-2xl xl:text-3xl">
        Operación
      </h2>
      <ul className="grid grid-cols-2 gap-2 md:gap-3">
        {shortcuts.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              className="flex h-full min-h-14 items-center gap-3 rounded-md border border-border bg-surface px-3 py-3 text-base font-bold text-foreground min-[360px]:text-lg md:min-h-20 md:flex-col md:justify-center md:gap-1 md:text-base lg:min-h-24 lg:flex-row lg:justify-start lg:gap-3 lg:text-lg xl:min-h-28 xl:text-xl"
            >
              <item.icon
                aria-hidden="true"
                className="size-6 shrink-0 text-primary xl:size-8"
              />
              <span className="min-w-0 break-words">{item.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
