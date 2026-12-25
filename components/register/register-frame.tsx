"use client";

import { createContext, useState, type ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { ContextSwitches } from "@/components/home/context-switches";
import { AppBar, AppRail, AppSidebar } from "@/components/shell/app-nav";
import { AppShell } from "@/components/ui/app-shell";
import { ROUTES } from "@/lib/routes";

export const RegisterViewContext = createContext<{
  saleView: boolean;
  setSaleView: (value: boolean) => void;
} | null>(null);

export function RegisterFrame({
  merchantName,
  branchName,
  children,
}: {
  merchantName: string;
  branchName: string;
  children: ReactNode;
}) {
  const [saleView, setSaleView] = useState(false);
  return (
    <RegisterViewContext.Provider value={{ saleView, setSaleView }}>
      <AppShell
        frame="workspace"
        sideNav={
          <>
            <AppSidebar current="caja" />
            <AppRail current="caja" />
          </>
        }
        bottomNav={<AppBar current="caja" collapse />}
        workspaceHeader={
          <div className="px-4 pt-3 min-[360px]:px-5 md:flex md:items-center md:justify-between md:gap-6 md:px-6 md:pt-6 lg:pl-[8.25rem] lg:pt-11 xl:hidden">
            <div className="flex flex-col gap-2 rounded-lg border border-border bg-surface p-3 md:w-full md:flex-row md:items-center md:justify-between md:gap-6 md:border-0 md:bg-transparent md:p-0">
              <div className="flex min-w-0 items-center gap-2">
                {saleView ? (
                  <button
                    type="button"
                    aria-label="Volver al catálogo"
                    className="-ml-2 flex size-11 shrink-0 items-center justify-center rounded-md text-foreground hover:bg-muted lg:hidden"
                    onClick={() => {
                      setSaleView(false);
                      requestAnimationFrame(() =>
                        document
                          .getElementById("caja-catalog-heading")
                          ?.focus(),
                      );
                    }}
                  >
                    <ArrowLeft aria-hidden="true" className="size-6" />
                  </button>
                ) : null}
                <Logo className="h-10 shrink-0 md:h-11" />
              </div>
              <ContextSwitches
                merchantName={merchantName}
                branchName={branchName}
                desde={ROUTES.caja}
                compact
                className="md:max-w-[35rem]"
              />
            </div>
          </div>
        }
      >
        <h1
          className={
            saleView
              ? "mb-4 hidden text-2xl font-bold lg:block"
              : "mb-4 text-2xl font-bold"
          }
        >
          Caja
        </h1>
        {children}
      </AppShell>
    </RegisterViewContext.Provider>
  );
}
