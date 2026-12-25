"use client";

import {
  createContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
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
  empty = false,
}: {
  merchantName: string;
  branchName: string;
  children: ReactNode;
  empty?: boolean;
}) {
  const [saleView, setSaleView] = useState(false);
  const shellRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const shell = shellRef.current;
    const main = shell?.querySelector("main");
    if (!shell || !main) return;
    function updateHeight() {
      if (!shell || !main) return;
      const topPadding = parseFloat(getComputedStyle(main).paddingTop) || 0;
      shell.style.setProperty(
        "--register-panel-height",
        `${Math.max(0, main.clientHeight - topPadding)}px`,
      );
    }
    updateHeight();
    const observer =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(updateHeight);
    observer?.observe(main);
    window.addEventListener("resize", updateHeight);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", updateHeight);
    };
  }, []);
  return (
    <RegisterViewContext.Provider value={{ saleView, setSaleView }}>
      <AppShell
        ref={shellRef}
        className="lg:[&_main]:py-0 xl:[&_main]:px-5"
        frame="workspace"
        header={
          <header className="hidden min-h-20 items-center justify-between gap-3 px-5 xl:flex">
            <h1 className="text-2xl font-bold text-foreground xl:text-3xl">
              Caja
            </h1>
            <ContextSwitches
              merchantName={merchantName}
              branchName={branchName}
              desde={ROUTES.caja}
              compact
              className="max-w-[35rem]"
            />
          </header>
        }
        sideNav={
          <>
            <AppSidebar current="caja" className="g01-desktop-sidebar" />
            <AppRail
              current="caja"
              className="g01-tablet-rail lg:my-6 lg:w-24"
            />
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
              ? "mb-4 hidden text-2xl font-bold"
              : empty
                ? "mb-4 text-2xl font-bold lg:pt-6 xl:hidden"
                : "mb-4 text-2xl font-bold lg:hidden"
          }
        >
          Caja
        </h1>
        {children}
      </AppShell>
    </RegisterViewContext.Provider>
  );
}
