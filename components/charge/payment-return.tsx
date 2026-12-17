import type { ComponentType, ReactNode } from "react";
import { Logo } from "@/components/brand/logo";
import { cn } from "@/lib/utils";

/**
 * Marco de las páginas públicas a las que Pey devuelve al comprador (S30/S31).
 * Solo marca: no lleva contexto, referencia ni controles del comerciante.
 */
export function PaymentReturnFrame({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-1 justify-center bg-canvas px-3 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] min-[360px]:px-4 md:items-center md:px-6 md:py-12">
      <div className="w-full max-w-[30rem] self-start md:self-center rounded-xl border border-border bg-surface shadow-card md:max-w-[32.5rem]">
        <header className="px-4 pt-4 min-[400px]:px-5 md:px-6">
          <Logo className="h-11" />
        </header>
        <main className="px-4 pt-8 pb-6 min-[400px]:px-5 md:px-6 md:pb-8">
          {children}
        </main>
      </div>
    </div>
  );
}

export function PaymentReturnCard({
  icon: Icon,
  tone,
  title,
  children,
}: {
  icon: ComponentType<{ className?: string; strokeWidth?: number }>;
  tone: "info" | "warning";
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="flex min-h-96 flex-col items-center justify-center rounded-lg border border-border bg-surface px-5 py-10 text-center">
      <Icon
        aria-hidden="true"
        className={cn(
          "size-16",
          tone === "info" ? "text-primary" : "text-status-warning",
        )}
        strokeWidth={1.5}
      />
      <h1 className="mt-5 text-[2rem] font-bold leading-10 text-foreground">
        {title}
      </h1>
      <p className="mt-4 text-lg text-ink-600">{children}</p>
    </section>
  );
}
