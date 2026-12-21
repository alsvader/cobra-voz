import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { ContextSwitches } from "@/components/home/context-switches";
import { AdminContextHeader } from "@/components/merchant/admin-context-header";
import { AppBar, AppRail, AppSidebar } from "@/components/shell/app-nav";
import { Skeleton } from "@/components/ui/skeleton";

type FocusedFormCurrent = "negocios" | "sucursales";

export type FocusedFormContext = {
  merchantName: string;
  branchName: string;
  desde: string;
};

/** Marco de tarea enfocada para altas de Administración (G09). */
export function FocusedFormFrame({
  current,
  context,
  backHref,
  backLabel,
  title,
  children,
}: {
  current: FocusedFormCurrent;
  context: FocusedFormContext;
  backHref: string;
  backLabel: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col bg-canvas md:fixed md:inset-x-0 md:bottom-0 md:top-[var(--offline-banner-h,0px)] md:overflow-hidden">
      <div className="hidden md:block xl:hidden">
        <AdminContextHeader {...context} />
      </div>
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <AppSidebar current={current} className="g01-desktop-sidebar" />
        <AppRail
          current={current}
          className="g01-tablet-rail lg:my-6 lg:w-24"
        />
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="hidden shrink-0 items-center justify-between gap-6 px-8 pt-8 xl:flex">
            <div className="flex min-w-0 items-center gap-2">
              <Link
                href={backHref}
                aria-label={backLabel}
                className="-ml-2 flex size-11 shrink-0 items-center justify-center rounded-md text-foreground hover:bg-muted"
              >
                <ArrowLeft aria-hidden="true" className="size-6" />
              </Link>
              <h1 className="text-3xl font-bold text-foreground">{title}</h1>
            </div>
            <ContextSwitches {...context} compact className="max-w-[35rem]" />
          </header>
          <div className="flex min-h-0 flex-1 justify-center px-3 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] min-[360px]:px-4 md:min-h-0 md:overflow-y-auto md:px-6 md:pt-8 md:pb-12 lg:pt-10 xl:px-8 xl:pb-12 xl:pt-6">
            <section className="flex w-full max-w-[30rem] flex-col self-start overflow-hidden rounded-xl border border-border bg-surface shadow-card md:max-w-[32.5rem]">
              <header className="flex min-h-14 items-center gap-3 border-b border-border px-4 pt-2 pb-3 min-[400px]:px-5 md:px-6 xl:hidden">
                <Link
                  href={backHref}
                  aria-label={backLabel}
                  className="-ml-2 flex size-11 shrink-0 items-center justify-center rounded-md text-foreground hover:bg-muted"
                >
                  <ArrowLeft aria-hidden="true" className="size-6" />
                </Link>
                <Logo className="h-10 md:hidden" />
              </header>
              <div className="px-4 pt-5 pb-6 min-[400px]:px-5 md:px-6 md:pt-6 md:pb-8 xl:pt-8">
                <h1 className="mb-8 text-2xl font-bold text-foreground md:text-3xl xl:hidden">
                  {title}
                </h1>
                {children}
              </div>
            </section>
          </div>
        </div>
      </div>
      <AppBar current={current} collapse />
    </div>
  );
}

export function FocusedFormSkeleton({
  current,
  withContextCard = false,
}: {
  current: FocusedFormCurrent;
  withContextCard?: boolean;
}) {
  return (
    <div className="flex flex-1 flex-col bg-canvas md:fixed md:inset-x-0 md:bottom-0 md:top-[var(--offline-banner-h,0px)] md:overflow-hidden">
      <div className="hidden md:block xl:hidden">
        <div className="px-4 pt-3 min-[360px]:px-5 md:px-6 md:pt-6 lg:pl-[8.25rem] lg:pt-11">
          <div className="flex items-center justify-between gap-6">
            <Skeleton className="h-10 w-36 md:h-11" />
            <Skeleton className="h-6 w-48" />
          </div>
        </div>
      </div>
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <AppSidebar current={current} className="g01-desktop-sidebar" />
        <AppRail
          current={current}
          className="g01-tablet-rail lg:my-6 lg:w-24"
        />
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="hidden shrink-0 items-center justify-between gap-6 px-8 pt-8 xl:flex">
            <div className="flex min-w-0 items-center gap-2">
              <Skeleton className="size-11 rounded-md" />
              <Skeleton className="h-8 w-56" />
            </div>
            <Skeleton className="h-6 w-48" />
          </header>
          <div className="flex min-h-0 flex-1 justify-center px-3 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] min-[360px]:px-4 md:min-h-0 md:overflow-y-auto md:px-6 md:pt-8 md:pb-12 lg:pt-10 xl:px-8 xl:pb-12 xl:pt-6">
            <div
              aria-hidden="true"
              className="flex w-full max-w-[30rem] flex-col self-start overflow-hidden rounded-xl border border-border bg-surface shadow-card md:max-w-[32.5rem]"
            >
              <div className="flex min-h-14 items-center gap-3 border-b border-border px-4 pt-2 pb-3 min-[400px]:px-5 md:px-6 xl:hidden">
                <Skeleton className="size-11 rounded-md" />
                <Skeleton className="h-10 w-32 md:hidden" />
              </div>
              <div className="flex flex-col gap-6 px-4 pt-5 pb-6 min-[400px]:px-5 md:px-6 md:pt-6 md:pb-8 xl:pt-8">
                <Skeleton className="h-8 w-48 xl:hidden" />
                {withContextCard ? (
                  <div className="flex items-center gap-3 rounded-md border border-border bg-surface p-3">
                    <Skeleton className="size-12 shrink-0 rounded-lg" />
                    <Skeleton className="h-6 w-40" />
                  </div>
                ) : null}
                <div className="flex flex-col gap-2">
                  <Skeleton className="h-5 w-40" />
                  <Skeleton className="h-12 w-full rounded-md" />
                </div>
                <Skeleton className="h-14 w-full rounded-button" />
              </div>
            </div>
          </div>
        </div>
      </div>
      <AppBar current={current} collapse />
    </div>
  );
}
