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

/** Cabecera neutra común a las pantallas públicas; no presupone logo ni sucursal. */
function BrandBarSkeleton({ wide = false }: { wide?: boolean }) {
  return (
    <div aria-hidden="true" className="bg-[#062d2b]">
      <div
        className={
          wide
            ? "mx-auto flex min-h-16 max-w-[1600px] items-center gap-3 px-4 sm:px-6 lg:px-6"
            : "mx-auto flex min-h-16 max-w-[1440px] items-center gap-3 px-4 sm:px-6 lg:px-8"
        }
      >
        <Skeleton className="h-6 w-36 max-w-[45%] bg-white/20" />
        <div className="ml-auto hidden items-center gap-5 md:flex">
          <Skeleton className="h-5 w-24 bg-white/20" />
          <Skeleton className="h-5 w-16 bg-white/20" />
          <Skeleton className="h-5 w-24 bg-white/20" />
          <Skeleton className="h-10 w-28 rounded-full bg-white/20" />
        </div>
        <Skeleton className="ml-auto size-10 bg-white/20 md:hidden" />
      </div>
    </div>
  );
}

function ProductCardsSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="grid grid-cols-2 gap-x-3 gap-y-5 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6 lg:gap-y-6"
    >
      {Array.from({ length: 8 }, (_, index) => (
        <div key={index} className="relative flex min-w-0 flex-col gap-2">
          <Skeleton className="aspect-[4/3] w-full rounded-xl" />
          <Skeleton className="h-5 w-3/4 lg:h-6" />
          <div className="flex items-center justify-between">
            <Skeleton className="h-5 w-16 lg:h-6" />
            <Skeleton className="size-10 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function MenuSkeletonContent() {
  return (
    <div className="flex min-h-full flex-col bg-[#f8f5ef]">
      <Status label="Cargando menú" />
      <BrandBarSkeleton wide />
      <div
        aria-hidden="true"
        className="flex min-h-44 flex-col justify-center gap-3 bg-[#102e2b] px-5 sm:min-h-56 sm:px-10 lg:min-h-64"
      >
        <Skeleton className="h-10 w-64 max-w-[80%] bg-white/20" />
        <Skeleton className="h-5 w-36 max-w-[70%] bg-white/20" />
      </div>
      <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-5 px-4 pt-5 pb-8 sm:px-6 lg:px-6">
        <div
          aria-hidden="true"
          className="relative h-12 w-full rounded-md border border-border-interactive bg-surface lg:mx-auto lg:max-w-xl"
        >
          <Skeleton className="absolute top-3.5 left-4 size-5 rounded-full" />
          <Skeleton className="absolute top-4 left-12 h-4 w-36" />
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
      </div>
    </div>
  );
}

function OrderRowsSkeleton({
  controls = false,
  count = 3,
}: {
  controls?: boolean;
  count?: number;
}) {
  return (
    <div
      aria-hidden="true"
      className="divide-y divide-[#ddd7ce] border-y border-[#ddd7ce]"
    >
      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          className="flex min-w-0 items-start gap-2 py-3 sm:gap-4"
        >
          <Skeleton className="size-14 shrink-0 rounded-lg sm:size-[72px]" />
          <div className="flex min-w-0 flex-1 flex-col gap-2 pt-1">
            <Skeleton className="h-5 w-4/5 max-w-52" />
            <Skeleton className="h-4 w-20 max-w-full" />
          </div>
          <div className="flex shrink-0 flex-col items-end gap-3">
            {controls ? (
              <>
                <Skeleton className="h-9 w-24 rounded-full" />
                <Skeleton className="h-4 w-16" />
              </>
            ) : (
              <Skeleton className="h-5 w-16" />
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

export function ConfirmSkeletonContent() {
  return (
    <div className="flex min-h-full flex-col bg-[#f8f5ef]">
      <Status label="Cargando confirmación del pedido" />
      <BrandBarSkeleton wide />
      <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-4 px-4 pt-5 pb-8 sm:px-6 lg:px-6">
        <Skeleton className="my-3 h-5 w-36" />
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-4 w-56 max-w-full lg:hidden" />
        <div className="flex flex-col gap-4 min-[960px]:max-lg:landscape:grid min-[960px]:max-lg:landscape:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] min-[960px]:max-lg:landscape:gap-6 lg:grid lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-6">
          <div className="flex min-w-0 flex-col gap-3">
            <div className="flex h-11 items-center justify-between">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-5 w-28" />
            </div>
            <OrderRowsSkeleton controls />
          </div>
          <div
            aria-hidden="true"
            className="flex min-w-0 flex-col gap-4 min-[960px]:max-lg:landscape:rounded-xl min-[960px]:max-lg:landscape:border min-[960px]:max-lg:landscape:border-[#ded8ce] min-[960px]:max-lg:landscape:p-5 lg:rounded-xl lg:border lg:border-[#ded8ce] lg:p-5"
          >
            <div className="flex items-center justify-between border-b border-[#ddd7ce] pb-3">
              <Skeleton className="h-6 w-44" />
              <Skeleton className="h-6 w-20 rounded-full" />
            </div>
            <div className="flex justify-between">
              <Skeleton className="h-5 w-20" />
              <Skeleton className="h-5 w-20" />
            </div>
            <Skeleton className="h-14 w-full rounded-lg" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-14 w-full rounded-lg" />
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
            <Skeleton className="size-14 shrink-0 rounded-lg sm:size-[72px]" />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <Skeleton className="h-4 w-3/5 max-w-64" />
              <Skeleton className="h-3 w-36 max-w-full" />
              <Skeleton className="h-5 w-20 sm:hidden" />
            </div>
            <div className="hidden shrink-0 flex-col items-end gap-2 sm:flex">
              <Skeleton className="h-6 w-20" />
              <Skeleton className="h-4 w-28" />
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
      <BrandBarSkeleton />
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
    <div className="flex min-h-full flex-col bg-[#f8f5ef]">
      <Status label="Cargando seguimiento del pedido" />
      <BrandBarSkeleton />
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-4 px-4 py-5 sm:px-6 lg:px-8">
        <Skeleton className="my-3 h-5 w-36" />
        <Skeleton className="h-8 w-56 max-w-full" />
        <Skeleton className="h-4 w-48 max-w-full lg:hidden" />
        <div className="grid items-start gap-5 lg:grid-cols-2 lg:gap-8">
          <div aria-hidden="true" className="flex min-w-0 flex-col gap-4">
            <Skeleton className="h-20 w-full rounded-xl" />
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-16 w-full rounded-xl" />
            <Skeleton className="h-5 w-40" />
            <div className="flex flex-col gap-3">
              {Array.from({ length: 4 }, (_, index) => (
                <div key={index} className="flex h-10 items-center gap-3">
                  <Skeleton className="size-6 rounded-full" />
                  <Skeleton className="h-5 w-40" />
                </div>
              ))}
            </div>
          </div>
          <div className="flex min-w-0 flex-col gap-3 rounded-xl border border-[#ded8ce] p-4 sm:p-5">
            <Skeleton className="h-6 w-28" />
            <OrderRowsSkeleton count={2} />
            <Skeleton className="h-12 w-full rounded-lg" />
          </div>
        </div>
        <Skeleton className="h-12 w-full sm:w-72" />
      </div>
    </div>
  );
}
