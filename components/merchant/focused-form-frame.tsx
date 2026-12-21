import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Skeleton } from "@/components/ui/skeleton";

/** Marco de tarea enfocada para altas de Administración (G09). */
export function FocusedFormFrame({
  backHref,
  backLabel,
  title,
  children,
}: {
  backHref: string;
  backLabel: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col bg-canvas">
      <div className="mx-auto flex w-full max-w-[32.5rem] flex-1 flex-col px-3 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] min-[360px]:px-4 md:px-0 md:pt-8 md:pb-12">
        <section className="flex w-full flex-col self-start overflow-hidden rounded-xl border border-border bg-surface shadow-card">
          <header className="flex min-h-14 items-center gap-3 border-b border-border px-4 pt-2 pb-3 min-[400px]:px-5 md:px-6">
            <Link
              href={backHref}
              aria-label={backLabel}
              className="-ml-2 flex size-11 shrink-0 items-center justify-center rounded-md text-foreground hover:bg-muted"
            >
              <ArrowLeft aria-hidden="true" className="size-6" />
            </Link>
            <Logo className="h-10" />
          </header>
          <div className="px-4 pt-5 pb-6 min-[400px]:px-5 md:px-6 md:pt-6 md:pb-8">
            <h1 className="mb-8 text-2xl font-bold text-foreground md:text-3xl">
              {title}
            </h1>
            {children}
          </div>
        </section>
      </div>
    </div>
  );
}

export function FocusedFormSkeleton() {
  return (
    <div className="flex flex-1 flex-col bg-canvas">
      <div className="mx-auto flex w-full max-w-[32.5rem] flex-1 flex-col px-3 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] min-[360px]:px-4 md:px-0 md:pt-8 md:pb-12">
        <div
          aria-hidden="true"
          className="flex w-full flex-col self-start overflow-hidden rounded-xl border border-border bg-surface shadow-card"
        >
          <div className="flex min-h-14 items-center gap-3 border-b border-border px-4 pt-2 pb-3 min-[400px]:px-5 md:px-6">
            <Skeleton className="size-11 rounded-md" />
            <Skeleton className="h-10 w-32" />
          </div>
          <div className="flex flex-col gap-6 px-4 pt-5 pb-6 min-[400px]:px-5 md:px-6 md:pt-6 md:pb-8">
            <Skeleton className="h-8 w-48" />
            <div className="flex flex-col gap-2">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-12 w-full rounded-md" />
            </div>
            <Skeleton className="h-14 w-full rounded-button" />
          </div>
        </div>
      </div>
    </div>
  );
}
