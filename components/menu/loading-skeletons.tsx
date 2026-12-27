"use client";

import { useSyncExternalStore } from "react";
import { Skeleton } from "@/components/ui/skeleton";

function Status({ label }: { label: string }) {
  return (
    <span role="status" className="sr-only">
      {label}
    </span>
  );
}

function HeaderSkeleton({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`flex flex-col gap-2 ${className}`}>
      <Skeleton className="h-10 w-64 max-w-full" />
      <Skeleton className="h-5 w-36" />
      <Skeleton className="h-4 w-48 max-w-full" />
    </div>
  );
}

function ProductCardsSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5"
    >
      {Array.from({ length: 10 }, (_, index) => (
        <div
          key={index}
          className="flex min-w-0 flex-col gap-2 rounded-[12px] border border-border bg-surface p-2 min-[360px]:p-[10px]"
        >
          <Skeleton className="aspect-square w-full" />
          <Skeleton className="h-5 w-4/5" />
          <Skeleton className="h-5 w-3/5" />
          <Skeleton className="mt-1 h-5 w-2/5" />
        </div>
      ))}
    </div>
  );
}

function CartBarSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-20 mx-auto flex min-h-16 max-w-shell items-center justify-between rounded-lg border border-border bg-surface p-4 lg:min-h-20 lg:max-w-2xl lg:px-6"
    >
      <div className="flex flex-col gap-2">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-5 w-24" />
      </div>
      <Skeleton className="h-5 w-28" />
    </div>
  );
}

export function MenuSkeletonContent() {
  return (
    <div className="flex flex-col gap-5 py-2 pb-28">
      <Status label="Cargando menú" />
      <HeaderSkeleton />
      <div
        aria-hidden="true"
        className="flex h-12 items-center gap-3 rounded-md border border-border-interactive bg-surface px-4"
      >
        <Skeleton className="size-5 rounded-full" />
        <Skeleton className="h-4 w-36" />
      </div>
      <div aria-hidden="true" className="flex gap-2 overflow-hidden">
        {[72, 156, 140, 144, 132, 120].map((width, i) => (
          <Skeleton
            key={i}
            className="h-11 shrink-0 rounded-full"
            style={{ width }}
          />
        ))}
      </div>
      <ProductCardsSkeleton />
      <CartBarSkeleton />
    </div>
  );
}

function OrderRowsSkeleton({
  controls = false,
  count = 3,
  bordered = true,
}: {
  controls?: boolean;
  count?: number;
  bordered?: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      className={
        bordered
          ? "divide-y divide-border rounded-[12px] border border-border bg-surface px-[10px]"
          : "divide-y divide-border"
      }
    >
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="flex min-w-0 items-center gap-3 py-3">
          <Skeleton className="size-12 shrink-0 min-[360px]:size-14" />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-4/5 max-w-52" />
            <Skeleton className="h-3 w-24 max-w-full" />
          </div>
          <div className="flex shrink-0 flex-col items-end gap-3">
            <Skeleton className="h-4 w-14" />
            {controls ? <Skeleton className="h-8 w-24" /> : null}
          </div>
        </div>
      ))}
    </div>
  );
}

export function ConfirmSkeletonContent() {
  return (
    <div className="flex flex-col gap-5 py-2">
      <Status label="Cargando confirmación del pedido" />
      <HeaderSkeleton className="hidden lg:flex" />
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 min-[960px]:max-lg:landscape:max-w-none lg:max-w-none">
        <Skeleton className="h-5 w-36" />
        <Skeleton className="h-10 w-64 max-w-full" />
        <Skeleton className="h-5 w-56 max-w-full lg:hidden" />
        <div className="flex flex-col gap-4 min-[960px]:max-lg:landscape:grid min-[960px]:max-lg:landscape:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] min-[960px]:max-lg:landscape:gap-6 lg:grid lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-6">
          <div className="flex flex-col gap-4">
            <Skeleton className="h-5 w-32" />
            <OrderRowsSkeleton controls />
          </div>
          <div className="flex flex-col gap-4">
            <Skeleton className="hidden h-5 w-40 min-[960px]:max-lg:landscape:block lg:block" />
            <Skeleton className="h-[88px] w-full rounded-lg" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-14 w-full" />
          </div>
        </div>
      </div>
    </div>
  );
}

function reviewStoredForCurrentPage() {
  if (typeof window === "undefined") return false;
  try {
    const match = /^\/m\/([0-9a-f]{32})\/?$/.exec(window.location.pathname);
    if (!match) return false;
    const savedBranch = window.sessionStorage.getItem(
      `cobravoz.vista.confirmar.${match[1]}`,
    );
    const branch = new URLSearchParams(window.location.search).get("sucursal");
    return !!savedBranch && (!branch || savedBranch === branch);
  } catch {
    return false;
  }
}

/** El servidor no conoce sessionStorage; la vista se determina al hidratar. */
export function MenuPageSkeletonContent({
  initialReviewing = false,
}: {
  initialReviewing?: boolean;
}) {
  const reviewing = useSyncExternalStore(
    () => () => {},
    () => initialReviewing || reviewStoredForCurrentPage(),
    () => initialReviewing,
  );
  return reviewing ? <ConfirmSkeletonContent /> : <MenuSkeletonContent />;
}

export function PurchaseRowsSkeleton({ status = true }: { status?: boolean }) {
  return (
    <div className="flex flex-col">
      {status ? <Status label="Cargando tus compras" /> : null}
      <div
        aria-hidden="true"
        className="divide-y divide-[#ddd7ce] border-b border-[#ddd7ce]"
      >
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="flex min-h-24 items-center gap-3 py-4 sm:px-2"
          >
            <Skeleton className="size-14 shrink-0" />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <Skeleton className="h-4 w-3/5 max-w-64" />
              <Skeleton className="h-3 w-36 max-w-full" />
              <Skeleton className="h-3 w-20" />
            </div>
            <Skeleton className="h-5 w-3" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function PurchasesSkeletonContent() {
  return (
    <div className="flex min-h-full flex-col bg-[#f8f5ef]">
      <Status label="Cargando compras" />
      <div
        aria-hidden="true"
        className="flex min-h-16 items-center bg-[#062d2b] px-4 sm:px-6 lg:px-8"
      >
        <Skeleton className="h-6 w-32" />
      </div>
      <div className="mx-auto flex w-full max-w-[1440px] flex-col px-4 py-4 sm:px-6 lg:px-8">
        <Skeleton className="my-3 h-5 w-36" />
        <Skeleton className="mt-3 h-8 w-44" />
        <div className="mt-7 flex justify-between border-b border-[#ddd7ce] pb-3">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="h-5 w-16" />
        </div>
        <PurchaseRowsSkeleton status={false} />
      </div>
    </div>
  );
}

export function TrackingSkeletonContent() {
  return (
    <div className="flex min-h-[calc(100dvh-3rem)] flex-col gap-3 py-2">
      <Status label="Cargando seguimiento del pedido" />
      <HeaderSkeleton className="hidden lg:flex" />
      <Skeleton className="my-3 h-5 w-36" />
      <HeaderSkeleton className="lg:hidden" />
      <section
        aria-hidden="true"
        className="flex flex-col gap-4 rounded-[12px] border border-border bg-surface p-3 lg:border-0 lg:bg-transparent lg:p-0"
      >
        <Skeleton className="h-6 w-52" />
        <div className="contents lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
          <div className="contents lg:flex lg:flex-col lg:gap-4 lg:rounded-[12px] lg:border lg:border-border lg:bg-surface lg:p-4">
            <Skeleton className="h-[50px] w-full" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-[94px] w-full" />
            <div className="flex flex-col gap-3">
              {Array.from({ length: 4 }, (_, index) => (
                <div key={index} className="flex items-center gap-3">
                  <Skeleton className="size-6 rounded-full" />
                  <Skeleton className="h-4 w-36" />
                </div>
              ))}
            </div>
          </div>
          <div className="contents lg:flex lg:flex-col lg:gap-4 lg:rounded-[12px] lg:border lg:border-border lg:bg-surface lg:p-4">
            <Skeleton className="hidden h-6 w-32 lg:block" />
            <OrderRowsSkeleton count={2} bordered={false} />
          </div>
        </div>
      </section>
      <Skeleton className="h-12 w-full lg:w-72" />
    </div>
  );
}
