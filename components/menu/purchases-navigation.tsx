"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  ChevronDown,
  MapPin,
  Menu,
  ReceiptText,
  ShoppingBag,
  Utensils,
  X,
} from "lucide-react";
import { publicMenuPath } from "@/lib/routes";
import type { PublicBranch } from "@/modules/menu/service";

/** Navegación del historial: cambiar de sucursal no altera borradores del carrito. */
export function PurchasesNavigation({
  publicCode,
  publicSlug = publicCode,
  branchId,
  merchantName,
  branches,
  branch,
  logoUrl,
}: {
  publicCode: string;
  publicSlug?: string;
  branchId?: string;
  merchantName: string;
  branches: PublicBranch[];
  branch: PublicBranch | null;
  logoUrl?: string;
}) {
  const [open, setOpen] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const menuHref = publicMenuPath(publicSlug, branchId);
  const purchasesHref = `${publicMenuPath(publicSlug)}/compras${branchId ? `?sucursal=${encodeURIComponent(branchId)}` : ""}`;
  const cartHref = `${menuHref}${menuHref.includes("?") ? "&" : "?"}vista=pedido`;
  const key = branchId ? `cobravoz.carrito.${publicCode}.${branchId}` : null;
  const snapshot = useSyncExternalStore(
    (onChange) => {
      window.addEventListener("storage", onChange);
      window.addEventListener("cobravoz-cart", onChange);
      return () => {
        window.removeEventListener("storage", onChange);
        window.removeEventListener("cobravoz-cart", onChange);
      };
    },
    () => {
      try {
        return key ? (window.localStorage.getItem(key) ?? "{}") : "{}";
      } catch {
        return "{}";
      }
    },
    () => "{}",
  );
  let units = 0;
  try {
    const parsed: unknown = JSON.parse(snapshot);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed))
      units = Object.values(parsed).reduce<number>(
        (sum, value) =>
          sum +
          (typeof value === "number" && Number.isSafeInteger(value) && value > 0
            ? Math.min(value, 99)
            : 0),
        0,
      );
  } catch {
    /* Un borrador inválido no bloquea la navegación. */
  }
  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      const target = event.target as Node | null;
      if (
        target &&
        !navRef.current?.contains(target) &&
        !toggleRef.current?.contains(target)
      )
        setOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
      }
    }
    const desktop =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(min-width: 768px)")
        : null;
    const closeOnDesktop = () => {
      if (desktop?.matches) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    desktop?.addEventListener("change", closeOnDesktop);
    closeOnDesktop();
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
      desktop?.removeEventListener("change", closeOnDesktop);
    };
  }, [open]);
  const branchName = branch?.name ?? "Sucursal";
  return (
    <>
      <header className="relative z-30 bg-[#062d2b] text-white">
        <div className="relative z-40 mx-auto flex min-h-16 max-w-[1440px] items-center gap-3 px-4 sm:px-6 lg:px-8">
          {logoUrl && !logoFailed ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={logoUrl}
              alt={`Logo de ${merchantName}`}
              onError={() => setLogoFailed(true)}
              className="max-h-12 max-w-36 object-contain object-left"
            />
          ) : (
            <span className="min-w-0 truncate text-lg font-bold">
              {merchantName}
            </span>
          )}
          <nav
            aria-label="Navegación de compras"
            className="ml-auto hidden shrink-0 items-center gap-1 md:flex lg:gap-4"
          >
            {branches.length > 1 ? (
              <details className="relative">
                <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-full px-3 text-sm font-semibold hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
                  <MapPin aria-hidden="true" className="size-4" />
                  <span className="max-w-28 truncate lg:max-w-48">
                    {branchName}
                  </span>
                  <ChevronDown aria-hidden="true" className="size-4" />
                </summary>
                <div className="absolute right-0 top-full z-40 min-w-56 rounded-xl border border-white/15 bg-[#062d2b] p-2 shadow-card">
                  {branches.map((item) => (
                    <a
                      key={item.id}
                      href={`${publicMenuPath(publicSlug)}/compras?sucursal=${encodeURIComponent(item.id)}`}
                      className="flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold transition-colors hover:bg-white/15 active:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    >
                      {item.name}
                      {item.id === branchId ? " · Actual" : ""}
                    </a>
                  ))}
                </div>
              </details>
            ) : (
              <span className="flex items-center gap-2 text-sm font-semibold">
                <MapPin aria-hidden="true" className="size-4" />
                {branchName}
              </span>
            )}
            <a
              href={menuHref}
              className="flex min-h-11 items-center gap-2 rounded-full px-2 text-sm font-semibold transition-colors hover:bg-white/15 active:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <Utensils aria-hidden="true" className="size-4" />
              Menú
            </a>
            <a
              href={purchasesHref}
              aria-current="page"
              className="flex min-h-11 items-center gap-2 rounded-full px-2 text-sm font-semibold transition-colors hover:bg-white/15 active:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <ReceiptText aria-hidden="true" className="size-4" />
              Mis compras
            </a>
            {units > 0 ? (
              <a
                href={cartHref}
                className="flex min-h-11 items-center gap-2 rounded-full border border-white/40 px-2 text-sm font-semibold transition-colors hover:bg-white/15 active:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <ShoppingBag aria-hidden="true" className="size-4" />
                Tu pedido ({units})
              </a>
            ) : (
              <button
                type="button"
                disabled
                className="flex min-h-11 cursor-not-allowed items-center gap-2 rounded-full border border-white/40 px-2 text-sm font-semibold opacity-50"
              >
                <ShoppingBag aria-hidden="true" className="size-4" />
                Tu pedido (0)
              </button>
            )}
          </nav>
          <button
            ref={toggleRef}
            type="button"
            aria-label={open ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={open}
            aria-controls="compras-navegacion"
            onClick={() => setOpen(!open)}
            className="ml-auto flex size-11 cursor-pointer items-center justify-center rounded-lg hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white md:hidden"
          >
            {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </button>
        </div>
        {open ? (
          <div className="absolute inset-x-0 top-full z-40 md:hidden">
            <nav
              ref={navRef}
              id="compras-navegacion"
              aria-label="Navegación de compras"
              className="menu-panel rounded-b-2xl border-t border-white/15 bg-[#062d2b] px-4 pt-2 pb-3 shadow-card"
            >
              <p className="px-2 py-2 text-xs font-bold uppercase tracking-wide text-white/70">
                Sucursal
              </p>
              {branches.length ? (
                branches.map((item) => (
                  <a
                    key={item.id}
                    href={`${publicMenuPath(publicSlug)}/compras?sucursal=${encodeURIComponent(item.id)}`}
                    aria-current={item.id === branchId ? "location" : undefined}
                    className="flex min-h-11 items-center gap-2 rounded-lg px-2 font-semibold transition-colors hover:bg-white/10 active:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    <MapPin aria-hidden="true" className="size-4" />
                    {item.name}
                    {item.id === branchId ? (
                      <span className="ml-auto text-xs text-white/70">
                        Actual
                      </span>
                    ) : null}
                  </a>
                ))
              ) : (
                <p className="px-2 py-3">{branchName}</p>
              )}
              <a
                href={menuHref}
                className="flex min-h-11 items-center gap-2 rounded-lg px-2 font-semibold transition-colors hover:bg-white/10 active:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <Utensils aria-hidden="true" className="size-4" />
                Menú
              </a>
              <a
                href={purchasesHref}
                aria-current="page"
                className="flex min-h-11 items-center gap-2 rounded-lg px-2 font-semibold transition-colors hover:bg-white/10 active:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <ReceiptText aria-hidden="true" className="size-4" />
                Mis compras
              </a>
              {units > 0 ? (
                <a
                  href={cartHref}
                  className="flex min-h-11 items-center gap-2 rounded-lg px-2 font-semibold transition-colors hover:bg-white/10 active:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <ShoppingBag aria-hidden="true" className="size-4" />
                  Tu pedido ({units})
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  className="flex min-h-11 cursor-not-allowed items-center gap-2 px-2 font-semibold opacity-50"
                >
                  <ShoppingBag aria-hidden="true" className="size-4" />
                  Tu pedido (0)
                </button>
              )}
            </nav>
          </div>
        ) : null}
      </header>
      {open ? (
        <div
          aria-hidden="true"
          className="fixed inset-x-0 bottom-0 top-16 z-20 bg-black/40 md:hidden"
        />
      ) : null}
    </>
  );
}
